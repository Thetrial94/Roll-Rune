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
import {
  createSession,
  verifySession,
  setSessionCookie,
  clearSessionCookie,
} from "@/lib/auth";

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

  const session = await verifySession();

  // Обработчик не знает про куки: он только просит установить или снять сессию.
  let nextSession: ApiSession | null | undefined;

  try {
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

    return NextResponse.json(result.body, { status: result.status });
  } catch (error) {
    console.error("Ошибка API:", url.pathname, error);
    return NextResponse.json(
      { error: "Внутренняя ошибка сервера" },
      { status: 500 },
    );
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
