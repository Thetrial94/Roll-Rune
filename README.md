# Roll & Rune

Помощник для настольной игры Pathfinder 2e: персонажи, инвентарь, магия,
сражения, справочники, кампании и карты. Интерфейс на русском.

Проект работает в двух режимах:

- **Серверный сайт** — Next.js, API, аккаунты и общие данные в YDB Document API.
- **Офлайн-приложение** — статическая сборка в Electron, Android WebView или
  браузере. Данные хранятся на устройстве; подключение аккаунта включает обмен
  с сервером. Интерфейсы игрока и мастера доступны во всех оболочках.

## Разработка

Нужен Node.js 22.12+ и npm. Команды работают в PowerShell и Bash.

```sh
cd site
npm ci
npm run dev
```

Приложение откроется на `http://localhost:3000`. Без параметров YDB в режиме
разработки используется память процесса: данные исчезнут при перезапуске.
Для офлайн-режима соберите экспорт командой `npm run build:offline`.

## Проверки

```sh
cd site
npm run typecheck
npm run lint
npm test -- --testTimeout=20000
npm audit
cd ../desktop
npm ci
npm test
npm audit
```

GitHub Actions выполняет проверки и сборки на Linux и Windows.
Локальный `npm test` в `desktop` проверяет протокол и установку обновлений
в изолированном окружении. Сценарии `smoke-*.js` требуют настоящего Electron.

## Сборка сервера с обновлением для настольного приложения

```sh
cd site
npm run build:offline
node scripts/pack-web.mjs out public/updates
npm run build:server
node scripts/verify-server.mjs
```

Последняя команда собирает статические ресурсы в `.next/standalone`, запускает
сервер с отдельной базой в памяти, проверяет API и части обновления и останавливает
процесс. Рабочую базу и аккаунты она не использует.

Для реального сервера обязательны `JWT_SECRET`, `YDB_ENDPOINT`,
`YDB_ACCESS_KEY_ID`, `YDB_SECRET_ACCESS_KEY`. Без базы production-сервер
отклоняет операции с данными. `ALLOW_IN_MEMORY_DB=1` предназначен только для
изолированных проверок. Секреты задаются в окружении, в Git их не добавляют.
Дополнительные настройки S3, OAuth и почты — в [инструкции облака](docs/CLOUD-SETUP.md).

`site/Dockerfile` выполняет обе сборки и включает пакет обновления в образ.
В SourceCraft выкладка запускается вручную: **Код → CI/CD → Новый запуск →
deploy → main**. Отправка кода в GitHub сама по себе сервер не обновляет.

## Windows-приложение

```sh
cd site
npm run build:offline
cd ../desktop
npm ci
npm run package:win
```

Результат — `desktop/dist/RollAndRune-win32-x64/RollAndRune.exe`. Переносится
вся папка. Версия оболочки и версия содержимого независимы: исправления
`desktop/main.js` и `desktop/updater.js` требуют полной замены оболочки.
Обновление содержимого — **Справка → Проверить обновления**.

Пользовательские данные хранятся отдельно, в профиле Electron. Папку профиля
не удаляют при обновлении приложения. Подробности — [desktop/README.md](desktop/README.md).

## Android

Исходники WebView и порядок сборки — [android/BUILD.md](android/BUILD.md).
Для выпуска APK нужны JDK, Android SDK/apktool и тот же ключ подписи, что у
установленной версии. Проверка TypeScript не заменяет проверку APK на устройстве.

## Структура и документы

| Папка | Содержимое |
| --- | --- |
| `site/app`, `site/components` | Экраны и компоненты |
| `site/lib` | Правила, API, хранение, синхронизация и тесты |
| `desktop` | Electron, обновления и проверки оболочки |
| `android` | Android WebView |
| `scripts`, `.sourcecraft`, `.github` | Сборка и CI |
| `docs` | Аудиты, архитектура, история и инструкции |

Актуальный технический аудит — [docs/CODE-AUDIT-2026-11-30.md](docs/CODE-AUDIT-2026-11-30.md).
История разработки — [docs/ROADMAP.md](docs/ROADMAP.md).

Исходники и ресурсы хранятся в Git; `node_modules`, `.next`, `out`, готовые
APK, desktop-сборки и архивы исключены. Правила и атрибуция используемых
игровых материалов приведены на экране «Лицензии» и в `site/public/OGL-1.0a.txt`.
