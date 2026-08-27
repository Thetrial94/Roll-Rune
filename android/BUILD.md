# Телефонная сборка: как пересобрать

APK собирается из той же статики, что и настольная программа, поэтому порядок
такой: сначала статический экспорт сайта, потом упаковка.

## Что нужно из инструментов

- Node 22 и JDK 17+
- `apktool.jar` и `uber-apk-signer.jar` — с GitHub Releases
- `android.jar` и дексер: в Ubuntu `apt install android-sdk-platform-23
  dalvik-exchange` (пакет `dalvik-exchange` — это Android `dx`)

В облачном окружении `dl.google.com` и Maven недоступны, поэтому обычный
Android SDK и Gradle не поднимаются — отсюда связка apt + apktool. На Windows
проще поставить Android Studio: там есть и `android.jar`, и `d8`, и Gradle.

## Порядок

1. Статика сайта:

   ```
   cd site
   OUTPUT_MODE=export npx next build      # получаем out/
   ```

2. Раскладка сборки: сложить в одну папку `AndroidManifest.xml`, `apktool.yml`,
   `res/`, `src/` из этой папки, а `site/out` положить в `assets/www`.

3. Java-часть:

   ```
   javac -source 8 -target 8 -bootclasspath android.jar -d classes $(find src -name "*.java")
   dalvik-exchange --dex --output=classes.dex classes
   ```

4. Упаковка и подпись:

   ```
   java -jar apktool.jar b . -o unsigned.apk
   java -jar uber-apk-signer.jar --apks unsigned.apk --out signed --allowResign
   ```

   apktool сам подхватывает лежащий рядом `classes.dex`, пересобирать smali
   не нужно.

## Про подпись

Подписываем отладочным ключом uber-apk-signer — он детерминированный, отпечаток
`1E:08:A9:03…B5:59:53`. Это тот же ключ, которым подписаны прошлые сборки,
поэтому новая версия ставится поверх старой как обновление, без удаления и
без потери данных. Если когда-нибудь ключ сменится, придётся удалять
приложение перед установкой — данные при этом пропадут.

## Версии

Версия проставляется в `apktool.yml` (`versionCode` / `versionName`). Держим
`versionName` равным версии настольной программы, `versionCode` увеличиваем на
единицу от прошлой сборки.

## Проверка

`test-apk.js` (Playwright) гоняет статику, **распакованную из готового APK**,
с заблокированной внешней сетью: открывает все экраны игрока, убеждается, что
режим мастера на телефоне недоступен, что инвентарь считает Bulk, что источники
заклинаний видны, что бой пишется в журнал, что localStorage переживает
переходы и офлайн-API отвечает. Запуск:

```
node serve.js <распакованный APK>/assets/www &
node test-apk.js
```

Чего проверить нельзя: запуск на настоящем Android — в облачном окружении нет
эмулятора и системных образов.
