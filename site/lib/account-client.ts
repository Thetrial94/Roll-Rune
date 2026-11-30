import {
  adoptRefreshedToken,
  apiUrl,
  authHeaders,
  loadLink,
  type ServerLink,
} from "@/lib/server-link";

/** Управление аккаунтом идёт к тому же серверу, что и синхронизация. */
export async function accountRequest(
  path: "/api/auth/account" | "/api/auth/change-password",
  init: RequestInit,
  link: ServerLink | null = loadLink(),
): Promise<Response> {
  if (!link && process.env.NEXT_PUBLIC_OFFLINE !== "0") {
    throw new Error("Сначала войдите в аккаунт в разделе «Аккаунт и синхронизация»");
  }
  const headers = new Headers(init.headers);
  for (const [key, value] of Object.entries(authHeaders(link))) headers.set(key, value);
  const response = await fetch(apiUrl(path, link), { ...init, headers });
  if (response.ok && init.method?.toUpperCase() !== "DELETE") adoptRefreshedToken(response, link);
  return response;
}
