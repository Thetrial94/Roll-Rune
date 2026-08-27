import type { NextConfig } from "next";

const basePath =
  process.env.BASE_PATH !== undefined ? process.env.BASE_PATH : "";

// Статический хостинг отдаёт каталоги: путь /character ищется как
// character/index.html. Включается только для выкладки на хостинг, чтобы
// настольная и телефонная сборки остались прежними.
const trailingSlash = process.env.TRAILING_SLASH === "1";

const nextConfig: NextConfig = {
  output: process.env.OUTPUT_MODE === "export" ? "export" : undefined,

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
