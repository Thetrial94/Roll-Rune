# Образ серверной версии Roll & Rune.
#
# Сборка в два слоя: сначала зависимости и статика, потом только то, что нужно
# для работы. Next.js собирается в режиме standalone — в итоговый образ едет
# сервер с уже вшитыми зависимостями, а не весь node_modules.

FROM node:22-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Сначала офлайновая сборка: из неё делается файл обновления для настольной
# программы. Она забирает его с сервера сама, поэтому статика приложения едет
# в том же образе, что и сервер, — версии всегда совпадают.
RUN OUTPUT_MODE=export npx next build \
  && node scripts/pack-web.mjs out public/updates \
  && rm -rf out .next

# Затем серверная сборка. Файл обновления уже лежит в public и попадает
# в образ вместе с остальной статикой.
ENV OUTPUT_MODE=standalone
RUN npx next build

FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
# Контейнер слушает порт, который передаёт платформа; 8080 — значение по умолчанию.
ENV PORT=8080
ENV HOSTNAME=0.0.0.0

# Пользователь без прав root: внутри контейнера нам ничего писать не нужно.
RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# public раздаётся сервером как есть: там лежит файл обновления настольной
# программы (/updates/latest.json и /updates/web.rnr).
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 8080

CMD ["node", "server.js"]
