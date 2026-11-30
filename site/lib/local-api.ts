/**
 * Офлайн-API: перехватывает fetch("/api/...") в браузере и выполняет ту же
 * логику, что и сервер, но поверх localStorage (см. lib/db.ts — эмулятор
 * DynamoDB, и lib/api-core.ts — общие обработчики).
 *
 * Подключается импортом в клиентском компоненте корневого layout и ставится
 * только в офлайновых сборках: настольной, телефонной и статическом сайте.
 * Когда приложение работает с настоящим сервером, перехватчик не нужен —
 * запросы уходят в маршруты Next.js.
 */
import {
  getUserByEmail,
  createUser,
  getCharacterById,
  deleteCharacter,
} from "@/lib/models";
import { hashPassword } from "@/lib/passwords";
import {
  routeRequest,
  type ApiSession,
  type ApiRequestContext,
} from "@/lib/api-core";

// ---------------------------------------------------------------------------
// Сессия (офлайн, один пользователь на устройство)
// ---------------------------------------------------------------------------

const SESSION_KEY = "pfc-session";
const DEFAULT_EMAIL = "player@local";
const DEFAULT_PASSWORD = "rollandrune";

type Session = ApiSession;

function getSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function setSession(session: Session | null): void {
  if (session) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    window.localStorage.removeItem(SESSION_KEY);
  }
}


/**
 * Убирает демонстрационного персонажа «default» и связанные с ним данные,
 * если они остались от прежних версий. Приложение стартует с пустым списком
 * персонажей — игрок создаёт своего сам.
 */
async function removeDemoCharacter(): Promise<void> {
  try {
    const demo = await getCharacterById("default");
    if (demo) {
      await deleteCharacter("default").catch(() => {});
    }
    // Если демо-персонаж был выбран активным — сбрасываем выбор.
    const activeRaw = window.localStorage.getItem("pf2e_active_character");
    if (activeRaw) {
      try {
        if (JSON.parse(activeRaw)?.id === "default") {
          window.localStorage.removeItem("pf2e_active_character");
        }
      } catch {
        //
      }
    }
  } catch {
    //
  }
}

/**
 * Первый запуск: создаём локального игрока и входим. Демо-персонаж больше не
 * создаётся — хранилище стартует пустым, персонажа заводит сам игрок.
 */
async function seed(): Promise<void> {
  // Разовая чистка: удалить демо-персонажа, оставшегося от прежних сборок.
  await removeDemoCharacter();
  if (window.localStorage.getItem("pfc-seeded") && getSession()) return;

  const existing = await getUserByEmail(DEFAULT_EMAIL);
  const user = existing ?? await createUser({
    email: DEFAULT_EMAIL,
    passwordHash: await hashPassword(DEFAULT_PASSWORD),
  });
  if (!getSession()) setSession({ userId: user.id, email: user.email });
  window.localStorage.setItem("pfc-seeded", "1");
}

// All startup requests share one initialization. Without this, two requests
// can both miss the default user and create different local owners.
let seeding: Promise<void> | null = null;
function ensureSeeded(): Promise<void> {
  if (!seeding) {
    seeding = seed().catch((error) => {
      seeding = null;
      throw error;
    });
  }
  return seeding;
}

// ---------------------------------------------------------------------------
// Вспомогательные структуры
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Контекст запроса в офлайне: сессия лежит в localStorage
// ---------------------------------------------------------------------------

function offlineContext(): ApiRequestContext {
  return {
    session: getSession(),
    setSession(next) {
      setSession(next);
    },
    offline: true,
  };
}

function install(): void {
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    let urlString: string;
    let method = init?.method ?? "GET";
    let bodyText: string | null = null;

    if (typeof input === "string") {
      urlString = input;
    } else if (input instanceof URL) {
      urlString = input.toString();
    } else {
      urlString = input.url;
      method = init?.method ?? input.method ?? "GET";
    }

    const url = new URL(urlString, window.location.origin);

    if (
      url.origin !== window.location.origin ||
      !url.pathname.startsWith("/api/")
    ) {
      return originalFetch(input, init);
    }

    if (init?.body != null) {
      bodyText = typeof init.body === "string" ? init.body : String(init.body);
    } else if (input instanceof Request) {
      try {
        bodyText = await input.clone().text();
      } catch {
        bodyText = null;
      }
    }

    let parsedBody: unknown = null;
    if (bodyText) {
      try {
        parsedBody = JSON.parse(bodyText);
      } catch {
        parsedBody = null;
      }
    }

    try {
      await ensureSeeded();
      const result = await routeRequest(
        method.toUpperCase(),
        url,
        parsedBody,
        offlineContext(),
      );
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Ошибка офлайн-API:", url.pathname, error);
      return new Response(
        JSON.stringify({ error: "Внутренняя ошибка офлайн-хранилища" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  };
}

// Перехватчик нужен только офлайновым сборкам. В серверной версии запросы
// уходят в настоящие маршруты, и подменять fetch нельзя.
if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_OFFLINE !== "0") {
  install();
}

export {};
