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

USER nextjs
EXPOSE 8080

CMD ["node", "server.js"]
