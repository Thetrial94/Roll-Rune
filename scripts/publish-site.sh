#!/usr/bin/env bash
#
# Ручная выкладка сайта на SourceCraft Sites — на случай, если не хочется
# ждать CI или у сборщика нет прав на запись в ветку release.
#
# Запуск из корня репозитория (в Git Bash на Windows тоже работает):
#   bash scripts/publish-site.sh
#
# Что делает: собирает статику с адресом подкаталога, складывает её в каталог
# site временной ветки release и отправляет её в репозиторий одной командой.
# История ветки release не копится: каждый раз это один свежий коммит.

set -e

BASE_PATH="${BASE_PATH:-/roll-and-rune}"
BRANCH="${BRANCH:-release}"
REMOTE_NAME="${REMOTE_NAME:-origin}"

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

if [ ! -d site ]; then
  echo "Запускайте из корня репозитория: каталога site рядом нет."
  exit 1
fi

remote="$(git remote get-url "$REMOTE_NAME")"
short="$(git rev-parse --short HEAD)"

echo "Собираю статику (адрес подкаталога: $BASE_PATH)…"
cd site
npm ci
OUTPUT_MODE=export BASE_PATH="$BASE_PATH" TRAILING_SLASH=1 npx next build
cd "$root"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

mkdir -p "$work/site"
cp -r site/out/. "$work/site/"

cd "$work"
git init -q -b "$BRANCH"
git config user.email "$(git -C "$root" config user.email || echo site@roll-and-rune)"
git config user.name "$(git -C "$root" config user.name || echo 'Roll & Rune')"
git add -A
git commit -q -m "Сайт из $short"
git push -q --force "$remote" "$BRANCH:$BRANCH"

echo "Готово. Сайт обновится за пару минут:"
echo "https://<слаг_организации>.sourcecraft.site/<название_репозитория>"
