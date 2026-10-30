/**
 * Серверные маршруты API.
 *
 * Обработчики общие с офлайн-режимом и лежат в `lib/api-core.ts`. Здесь только
 * то, что специфично для сервера: разбор запроса, сессия в подписанной куке и
 * ответ в формате Next.js. Один перехватывающий маршрут вместо двух десятков
 * файлов — потому что разбор адресов уже написан в ядре.
 */

import { NextResponse, type NextRequest } from "next/server";
import { routeRequest, type ApiSession } from "@/lib/api-core";
import { getUserById } from "@/lib/models";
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
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    // Без этого браузер не покажет странице заголовок с продлённым токеном.
    "Access-Control-Expose-Headers": REFRESHED_TOKEN_HEADER,
    "Access-Control-Max-Age": "86400",
  };
}

// Данные приходят из базы, кэшировать ответы нельзя.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function handle(request: NextRequest): Promise<NextResponse> {
  const url = new URL(request.url);

  let body: unknown = null;
  if (request.method !== "GET" && request.method !== "DELETE") {
    try {
      const text = await request.text();
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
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
    // Подписанный токен удалённого аккаунта больше не даёт доступа к записи.
    if (session && !(await getUserById(session.userId))) {
      await clearSessionCookie();
      return NextResponse.json(
        { error: "Аккаунт удалён. Войдите заново" },
        { status: 401, headers: corsHeaders() },
      );
    }
    const result = await routeRequest(request.method, url, body, {
      session: session ? { userId: session.userId, email: session.email } : null,
      setSession(value) {
        nextSession = value;
      },
      offline: false,
    });

    if (nextSession !== undefined) {
      if (nextSession) {
        await setSessionCookie(await createSession(nextSession));
      } else {
        await clearSessionCookie();
      }
    }

    // Запрос токена: ядро проверило пароль, подпись — здесь.
    const issue = (result.body as { issueTokenFor?: ApiSession })?.issueTokenFor;
    if (issue) {
      const token = await createDeviceToken(issue);
      return NextResponse.json(
        { token, user: { id: issue.userId, email: issue.email } },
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
      needsRefresh(session.iat, Math.floor(Date.now() / 1000))
    ) {
      headers[REFRESHED_TOKEN_HEADER] = await createDeviceToken({
        userId: session.userId,
        email: session.email,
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
