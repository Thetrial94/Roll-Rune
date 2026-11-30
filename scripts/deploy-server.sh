#!/usr/bin/env bash
#
# Выкладка серверной версии Roll & Rune в Yandex Cloud со своего компьютера.
#
# Делает три вещи: собирает образ, кладёт его в Container Registry и поднимает
# новую ревизию контейнера. Тот же порядок, что и в рабочем процессе deploy,
# только без CI — пригодится для первого запуска и когда что-то отлаживаете.
#
# Нужны: docker, yc (Yandex Cloud CLI) с выполненным `yc init`.
#
# Перед запуском задайте переменные:
#   YC_REGISTRY_ID          — идентификатор реестра контейнеров
#   YC_CONTAINER_SA_ID      — сервисный аккаунт, от имени которого работает контейнер
#   YDB_ENDPOINT            — адрес Document API базы
#   YDB_ACCESS_KEY_ID       — ключ доступа к базе
#   YDB_SECRET_ACCESS_KEY   — секрет ключа
#   JWT_SECRET              — длинная случайная строка для подписи сессий
#
# Запуск из корня репозитория:
#   bash scripts/deploy-server.sh

set -euo pipefail

CONTAINER_NAME="${CONTAINER_NAME:-roll-and-rune}"
IMAGE_NAME="${IMAGE_NAME:-roll-and-rune}"

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root/site"

for name in YC_REGISTRY_ID YC_CONTAINER_SA_ID YDB_ENDPOINT YDB_ACCESS_KEY_ID YDB_SECRET_ACCESS_KEY JWT_SECRET; do
  if [ -z "${!name:-}" ]; then
    echo "Не задана переменная $name"
    exit 1
  fi
done

tag="cr.yandex/$YC_REGISTRY_ID/$IMAGE_NAME:$(git rev-parse --short HEAD)"

echo "Собираю образ $tag…"
docker build -t "$tag" .

echo "Отправляю в реестр…"
yc iam create-token | docker login --username iam --password-stdin cr.yandex
docker push "$tag"

echo "Поднимаю новую ревизию контейнера $CONTAINER_NAME…"
# Pass configured optional services, just like the CI deployment.
# Values stay in environment/arguments; never print them to the log.
optional_env=()
for name in S3_BUCKET S3_ENDPOINT S3_REGION S3_ACCESS_KEY_ID S3_SECRET_ACCESS_KEY \
  APP_URL YANDEX_CLIENT_ID YANDEX_CLIENT_SECRET POSTBOX_ACCESS_KEY_ID \
  POSTBOX_SECRET_ACCESS_KEY MAIL_FROM POSTBOX_REGION POSTBOX_ENDPOINT; do
  if [ -n "${!name:-}" ]; then
    optional_env+=(--environment "$name=${!name}")
  fi
done
yc serverless container revision deploy \
  --container-name "$CONTAINER_NAME" \
  --image "$tag" \
  --cores 1 \
  --memory 512MB \
  --concurrency 4 \
  --execution-timeout 30s \
  --service-account-id "$YC_CONTAINER_SA_ID" \
  --environment YDB_ENDPOINT="$YDB_ENDPOINT" \
  --environment YDB_ACCESS_KEY_ID="$YDB_ACCESS_KEY_ID" \
  --environment YDB_SECRET_ACCESS_KEY="$YDB_SECRET_ACCESS_KEY" \
  --environment JWT_SECRET="$JWT_SECRET" \
  --environment NODE_ENV=production \
  "${optional_env[@]}"

echo "Готово. Адрес контейнера:"
yc serverless container get --name "$CONTAINER_NAME" --format json | grep -o '"url": "[^"]*"'
