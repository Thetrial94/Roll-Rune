import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { DEVICE_TOKEN_DAYS } from "@/lib/token-refresh";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "dev-secret-change-in-production"
);

const COOKIE_NAME = "session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export interface SessionPayload {
  userId: string;
  email: string;
  /** Когда выдан, секунды: ставится при подписи и читается при проверке. */
  iat?: number;
}

export async function createSession(
  payload: SessionPayload,
  expiresIn = "7d",
): Promise<string> {
  const { userId, email } = payload;
  return new SignJWT({ userId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
}

/** Токен для приложения на устройстве: живёт долго и продлевается обменом. */
export function createDeviceToken(payload: SessionPayload): Promise<string> {
  return createSession(payload, `${DEVICE_TOKEN_DAYS}d`);
}

/** Проверка токена из заголовка: им пользуются настольная и телефонная версии. */
export async function verifyToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function verifySession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
}
