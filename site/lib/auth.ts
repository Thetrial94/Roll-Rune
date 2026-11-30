import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { DEVICE_TOKEN_DAYS } from "@/lib/token-refresh";

function sessionSecret(): Uint8Array {
  const configured = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "production" && (!configured || configured === "dev-secret-change-in-production")) {
    throw new Error("JWT_SECRET must be configured for the production server");
  }
  return new TextEncoder().encode(configured || "dev-secret-change-in-production");
}

const COOKIE_NAME = "session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export interface SessionPayload {
  userId: string;
  email: string;
  authVersion?: string;
  /** Когда выдан, секунды: ставится при подписи и читается при проверке. */
  iat?: number;
}

export async function createSession(
  payload: SessionPayload,
  expiresIn = "7d",
): Promise<string> {
  const { userId, email, authVersion } = payload;
  return new SignJWT({ userId, email, ...(authVersion ? { authVersion } : {}) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(sessionSecret());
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
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    if (typeof payload.userId !== "string" || !payload.userId ||
        typeof payload.email !== "string" || !payload.email ||
        typeof payload.exp !== "number" || typeof payload.iat !== "number") return null;
    if (payload.authVersion !== undefined && typeof payload.authVersion !== "string") return null;
    return { userId: payload.userId, email: payload.email, iat: payload.iat,
      ...(typeof payload.authVersion === "string" ? { authVersion: payload.authVersion } : {}) };
  } catch {
    return null;
  }
}

export async function verifySession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    return verifyToken(token);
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
