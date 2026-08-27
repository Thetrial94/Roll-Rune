/**
 * Начало входа через Яндекс ID: уводим игрока на страницу согласия.
 *
 * Вместе с запросом уходит одноразовая метка state; её же кладём в короткую
 * куку. Вернувшись, сверяем — так чужая ссылка не сможет подсунуть нам чужой
 * код авторизации.
 */

import { NextResponse, type NextRequest } from "next/server";
import { readYandexConfig, authorizeUrl } from "@/lib/oauth-yandex";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const STATE_COOKIE = "yandex-oauth-state";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const config = readYandexConfig();
  if (!config) {
    return NextResponse.json(
      { error: "Вход через Яндекс не настроен" },
      { status: 503 },
    );
  }

  const state = crypto.randomUUID();
  const response = NextResponse.redirect(authorizeUrl(config, state));
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  void request;
  return response;
}
