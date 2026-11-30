/**
 * Возврат из Яндекс ID: меняем код на токен, узнаём адрес почты и открываем
 * сессию. Пароль при этом нигде не появляется.
 */

import { NextResponse, type NextRequest } from "next/server";
import {
  readYandexConfig,
  exchangeCode,
  fetchProfile,
} from "@/lib/oauth-yandex";
import { findOrCreateYandexUser } from "@/lib/models";
import { createSession, setSessionCookie } from "@/lib/auth";
import { STATE_COOKIE } from "../route.server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function back(request: NextRequest, error?: string): NextResponse {
  const url = new URL(error ? `/login?error=${error}` : "/", request.url);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const config = readYandexConfig();
  if (!config) return back(request, "yandex-off");

  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const expected = request.cookies.get(STATE_COOKIE)?.value;

  if (params.get("error")) return back(request, "yandex-denied");
  if (!code || !state || !expected || state !== expected) {
    return back(request, "yandex-state");
  }

  const token = await exchangeCode(config, code);
  if (!token) return back(request, "yandex-token");

  const profile = await fetchProfile(token);
  if (!profile) return back(request, "yandex-profile");

  const user = await findOrCreateYandexUser(profile);
  await setSessionCookie(
    await createSession({ userId: user.id, email: user.email, authVersion: user.authVersion }),
  );

  const response = back(request);
  response.cookies.delete(STATE_COOKIE);
  return response;
}
