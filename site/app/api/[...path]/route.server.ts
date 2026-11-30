/**
 * Серверные маршруты API.
 *
 * Обработчики общие с офлайн-режимом и лежат в `lib/api-core.ts`. Здесь только
 * то, что специфично для сервера: разбор запроса, сессия в подписанной куке и
 * ответ в формате Next.js. Один перехватывающий маршрут вместо двух десятков
 * файлов — потому что разбор адресов уже написан в ядре.
 */

import { NextResponse, type NextRequest } from "next/server";
import "@/lib/server-db-context";
import { routeRequest, type ApiSession } from "@/lib/api-core";
import { getUserById } from "@/lib/models";
import { consumeAuthAttempt } from "@/lib/auth-rate-limit";
import { needsRefresh, REFRESHED_TOKEN_HEADER } from "@/lib/token-refresh";
import {
  createSession,
  createDeviceToken,
  verifySession,
  verifyToken,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth";

/**
 * Настольная и телефонная версии обращаются к серверу с другого адреса, поэтому
 * им нужны заголовки общего доступа и токен вместо куки.
 */
function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,Idempotency-Key",
    // Без этого браузер не покажет странице заголовок с продлённым токеном.
    "Access-Control-Expose-Headers": REFRESHED_TOKEN_HEADER,
    "Access-Control-Max-Age": "86400",
  };
}

// Данные приходят из базы, кэшировать ответы нельзя.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const MAX_REQUEST_BYTES = 2 * 1024 * 1024;

async function handle(request: NextRequest): Promise<NextResponse> {
  const url = new URL(request.url);
  const operationId = request.headers.get("idempotency-key") ?? undefined;
  if (operationId && !/^[\x21-\x7e]{1,200}$/.test(operationId)) {
    return NextResponse.json({ error: "Некорректный Idempotency-Key" }, { status: 400, headers: corsHeaders() });
  }

  let body: unknown = null;
  if (request.method !== "GET" && request.method !== "DELETE") {
    if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: "Запрос слишком большой" }, { status: 413, headers: corsHeaders() });
    }
    try {
      const reader = request.body?.getReader();
      const chunks: Uint8Array[] = [];
      let bytes = 0;
      if (reader) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > MAX_REQUEST_BYTES) {
              await reader.cancel();
              return NextResponse.json({ error: "Запрос слишком большой" }, { status: 413, headers: corsHeaders() });
            }
            chunks.push(value);
          }
        } finally { reader.releaseLock(); }
      }
      const text = Buffer.concat(chunks).toString("utf8");
      body = text ? JSON.parse(text) : null;
    } catch {
      return NextResponse.json({ error: "Некорректный JSON" }, { status: 400, headers: corsHeaders() });
    }
  }

  // Кука — для сайта, токен — для приложений.
  const bearer = request.headers.get("authorization");
  const session = bearer?.toLowerCase().startsWith("bearer ")
    ? await verifyToken(bearer.slice(7).trim())
    : await verifySession();

  // Обработчик не знает про куки: он только просит установить или снять сессию.
  let nextSession: ApiSession | null | undefined;

  try {
    if (request.method === "POST" && /^\/api\/auth\/(login|token|register|forgot-password|reset-password)\/?$/.test(url.pathname)) {
      const data = body as { email?: unknown; token?: unknown } | null;
      const identity = typeof data?.email === "string" ? `email:${data.email.slice(0, 320)}`
        : typeof data?.token === "string" ? `reset:${data.token.slice(0, 512)}` : "invalid-auth-input";
      // Failure to read/write the limiter fails closed through the error handler.
      const limit = await consumeAuthAttempt(identity);
      if (!limit.allowed) {
        return NextResponse.json({ error: "Слишком много попыток. Повторите через минуту" }, {
          status: 429, headers: { ...corsHeaders(), "Retry-After": String(limit.retryAfter) },
        });
      }
    }
    // Подписанный токен удалённого аккаунта больше не даёт доступа к записи.
    const account = session ? await getUserById(session.userId) : null;
    if (session && (!account || account.authVersion !== session.authVersion)) {
      await clearSessionCookie();
      return NextResponse.json(
        { error: "Сессия недействительна. Войдите заново" },
        { status: 401, headers: corsHeaders() },
      );
    }
    if (account?.deletionPending && !(request.method === "DELETE" && url.pathname.replace(/\/+$/, "") === "/api/auth/account")) {
      // Keep the existing cookie/token usable only for resuming cleanup.
      return NextResponse.json(
        { error: "Удаление аккаунта ещё не завершено. Повторите удаление из текущей сессии" },
        { status: 409, headers: corsHeaders() },
      );
    }
    const result = await routeRequest(request.method, url, body, {
      session: session ? { userId: session.userId, email: session.email, authVersion: session.authVersion } : null,
      setSession(value) {
        nextSession = value;
      },
      offline: false,
      operationId,
    });

    if (nextSession !== undefined && result.status < 400) {
      if (nextSession) {
        await setSessionCookie(await createSession(nextSession));
      } else {
        await clearSessionCookie();
      }
    }

    // Запрос токена: ядро проверило пароль, подпись — здесь.
    const issue = (result.body as { issueTokenFor?: ApiSession & { accountCreatedAt?: string } })?.issueTokenFor;
    if (issue) {
      const token = await createDeviceToken({ userId: issue.userId, email: issue.email, authVersion: issue.authVersion });
      return NextResponse.json(
        { token, user: { id: issue.userId, email: issue.email, createdAt: issue.accountCreatedAt } },
        { status: 200, headers: corsHeaders() },
      );
    }

    // Приложение, которым пользуются, не должно терять вход: токен старше
    // суток при успешном запросе заменяется свежим на новый долгий срок.
    const headers = corsHeaders();
    if (
      session &&
      nextSession !== null &&
      bearer &&
      result.status < 400 &&
      (needsRefresh(session.iat, Math.floor(Date.now() / 1000)) ||
        (nextSession !== undefined && nextSession.authVersion !== session.authVersion))
    ) {
      headers[REFRESHED_TOKEN_HEADER] = await createDeviceToken({
        userId: session.userId,
        email: session.email,
        authVersion: nextSession?.authVersion ?? session.authVersion,
      });
    }

    return NextResponse.json(result.body, {
      status: result.status,
      headers,
    });
  } catch (error) {
    console.error("Ошибка API:", url.pathname, error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500, headers: corsHeaders() },
    );
  }
}

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
