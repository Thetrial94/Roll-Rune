import type { NextConfig } from "next";
import path from "node:path";

const basePath =
  process.env.BASE_PATH !== undefined ? process.env.BASE_PATH : "";

// Статический хостинг отдаёт каталоги: путь /character ищется как
// character/index.html. Включается только для выкладки на хостинг, чтобы
// настольная и телефонная сборки остались прежними.
const trailingSlash = process.env.TRAILING_SLASH === "1";

// Офлайновая сборка (настольная, телефонная, статический сайт) перехватывает
// запросы к /api и работает поверх localStorage. Серверная — ходит в настоящие
// маршруты. Признак передаётся в клиентский код на этапе сборки.
const offline = process.env.OUTPUT_MODE === "export";

const nextConfig: NextConfig = {
  output:
    process.env.OUTPUT_MODE === "export"
      ? "export"
      : process.env.OUTPUT_MODE === "standalone"
        ? "standalone"
        : undefined,

  env: {
    NEXT_PUBLIC_OFFLINE: offline ? "1" : "0",
    // Нарисованные тайлы лежат в public и грузятся из кода, а не через <img>,
    // поэтому путь до них нужно собирать вручную — с учётом basePath хостинга.
    NEXT_PUBLIC_BASE_PATH: basePath,
  },

  // Серверные маршруты лежат в файлах вида route.server.ts. В статический
  // экспорт они не входят: там API обслуживает перехватчик в браузере, а
  // сборщик на такие маршруты ругается.
  pageExtensions: offline
    ? ["tsx", "ts", "jsx", "js"]
    : ["server.ts", "tsx", "ts", "jsx", "js"],

  // Корень трассировки — сама папка site: иначе standalone-сборка уезжает во
  // вложенный каталог по имени репозитория, и путь до сервера «плывёт».
  outputFileTracingRoot: path.join(__dirname),

  // Клиент DynamoDB нужен только серверу и в браузерную сборку попадать не должен.
  serverExternalPackages: ["@aws-sdk/client-dynamodb"],

  // В офлайновой сборке облачного хранилища нет: подменяем модуль заглушкой,
  // иначе клиент S3 уезжает в APK отдельным чанком на двести килобайт.
  ...(offline && {
    turbopack: {
      resolveAlias: {
        "@/lib/blob-remote": "./lib/blob-remote.offline.ts",
      },
    },
  }),

  ...(trailingSlash && { trailingSlash: true }),

  ...(basePath && {
    basePath,
    assetPrefix: basePath,
  }),

  ...(process.env.OUTPUT_MODE === "export" && {
    images: {
      unoptimized: true,
    },
  }),
  allowedDevOrigins: ["*"],

  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
