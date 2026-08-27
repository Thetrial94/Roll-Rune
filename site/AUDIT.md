# AUDIT.md — аудит перед тремя фичами (PF2e-компаньон)

## 1. Стек (фактический)

Не нативный Android. Приложение — **Next.js 16 (static export) + React 19 +
TypeScript**, упакованное в **WebView-APK** через apktool. Данные — **localStorage**
(эмулятор DynamoDB DocumentClient в `lib/db.ts`), доступ через офлайн-перехватчик
`fetch("/api/…")` в `lib/local-api.ts`. Нет Kotlin, Compose, Room, Gradle, Hilt.

Следствия для ТЗ:
- `./gradlew assembleDebug` → неприменимо; сборка = `next build` (export) →
  синхронизация в `apk/assets/www` → apktool → подпись uber-apk-signer.
- «Миграции Room» → неприменимо; вместо этого версионирование ключей localStorage
  и мягкие апгрейды схемы при чтении.
- Юнит-тесты → добавляю **vitest** (сейчас тестов нет). Требование «100% покрытие
  логики Bulk/XP/Elite-Weak» выполняю на TS-модулях.
- minSdk/targetSdk заданы в упакованном манифесте apktool, не в Gradle.

Решения (согласовано): **Legacy edition**, **комплаенс сейчас** (переименование,
чистка торговых марок, удаление Restricted Material, экран лицензий), датасет
существ/заклинаний **предоставит заказчик**.

## 2. Текущая схема данных (ключевое)

- `Pf2eCharacter` (`lib/models.ts`): характеристики, навыки (`Pf2eSkill[]`),
  владения, hp/КД/спасброски, `feats: string[]`, и **заклинания унифицированно**:
  `spells: string[]`, `focuses: string[]`, `spellSlots: Record<string,number>`,
  `spellDc: number`. Ни традиции, ни типа каста, ни репертуара, ни подготовленных
  слотов — единая плоская модель.
- `InventoryItem` (`lib/models.ts`): `quantity, weight:number(кг), price, category,
  equipSlot, damageDice/Bonus/Type`. **Bulk отсутствует полностью** — вес в кг,
  нагрузки/лимитов/контейнеров нет.
- `EquipmentState`: `slots: Record<EquipmentSlot,string|null>` и
  `runes: Record<EquipmentSlot, Record<string,string>|null>`. Руны уже
  модификаторы на надетом предмете (potency/striking/property), но только для
  надетых слотов; переноса рун и сборки итогового имени нет.
- Справочники: `lib/pf2e-armor.ts` (в т.ч. поле `bulk` у доспехов — не используется
  для нагрузки), `lib/pf2e-weapons.ts`, `lib/spells-data.ts` (Spell: `name, level,
  traditions[]`; FocusSpell), `lib/data.ts` (shopData, worldData: races/classes/
  **gods/locations**/bestiary — без уровней/статблоков у существ).

## 3. Где что считается

- **Bulk:** нигде. Нужно строить с нуля.
- **Заклинания:** хранятся в `character.spells/spellSlots/spellDc`; отображение в
  `pf2e-character-sheet.tsx` / `character-sheet-view.tsx`. КС и слоты вводятся
  вручную (авторасчёта нет).
- **Руны:** `lib/combat-stats.ts` (`parseRuneBonuses`) читает `equipment.runes` и
  даёт бонусы к КД/атаке/урону/спасброскам. Цена рун — `getRunePrice`.
- **Существа/бой:** нет ни модели существа с уровнем, ни инициативы, ни столкновений.

## 4. Точки интеграции для новых фич

- **Фича C (инвентарь/Bulk):** новый модуль `lib/bulk.ts` (арифметика в десятых),
  расширение `InventoryItem` полями `bulkTenths`, `state (WORN|HELD|STOWED)`,
  `containerId`, `invested`, `perNBulk` (боеприпасы); экран `/inventory`
  (`components/inventory-list.tsx`, `equipment-section.tsx`) переводится на Bulk.
  Руны — вынести в структуру предмета (`potency/striking/propertyRunes[]`) с
  переносом и сборкой имени. Свитки — удаление при касте (связь с фичей B).
- **Фича B (заклинания):** новые сущности `SpellcastingEntry`, `PreparedSlot`,
  `RepertoireSpell`, `SpontaneousPool`, `FocusPool`, `InnateSpell` + источники-
  предметы (посох/жезл/свиток/талисман). Новый экран «Магия» с табами по entry,
  «Daily preparations», undo. Старое поле `spellSlots` мигрируется.
- **Фича A (столкновения/инициатива):** модель существа (уровень, трейты, статы,
  XP-роль) — из датасета заказчика; движок бюджета/шаблонов/Elite-Weak
  (`lib/encounter.ts`), экран генератора и трекер инициативы (переживает
  process death → хранение в localStorage-«Room»). Частично переиспользуем уже
  добавленный ранее боевой экран `combat-view.tsx`/`combat-session.ts`.

## 5. Найденные баги/риски инвентаря (до фичи C)

1. **Нет Bulk/нагрузки** — вес в кг, лимиты Силы не считаются (весь §C нужно писать).
2. **Монеты без Bulk** (1000 монет = 1 Bulk) — не учитывается.
3. **Рюкзак/контейнеры** — отсутствуют (первые 2 Bulk в надетом рюкзаке и пересчёт
   при снятии — баг №1 из ТЗ; тест обязателен).
4. **Investment-лимит (10/день)** — нет счётчика.
5. **Руны** только на надетых слотах, без переноса и без итогового имени предмета.
6. **Свиток при касте** не удаляется (нет связи заклинания↔инвентарь).

## 6. Комплаенс (§0) — что предстоит

- Переименование приложения (имя ждём), чистка «Pathfinder/Golarion/Paizo» из
  строк/манифеста/метаданных (`grep -ri`), подзаголовок-дисклеймер.
- **Удаление Restricted Material**: разделы «Боги» и «Локации» из `worldData`,
  чистка именованного лора из описаний (оставить механику: расы/классы/статблоки).
- Экран «Лицензии»: полный ORC-нотис, attribution chain, «Unofficial / not
  endorsed by Paizo».
- Иконки — только свои/совместимые (game-icons.net CC BY 3.0 с атрибуцией).

## 7. Оценка объёма (порядок работ §5)

1. Комплаенс (переименование + удаление Restricted + экран лицензий) — средняя.
2. Фича C (Bulk/контейнеры/руны/investment + vitest-тесты §4.5) — крупная,
   фундамент.
3. Фича B (три модели каста + источники-предметы + UI) — крупная.
4. Фича A (движок бюджета/Elite-Weak + генератор + трекер) — крупная; данные существ
   от заказчика.

Реализуется поэтапно с отдельной проверкой и промежуточными APK.
