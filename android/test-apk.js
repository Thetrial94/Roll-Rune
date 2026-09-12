// Проверка статики, распакованной из готового APK: экраны игрока, новые
// разделы последних этапов, сохранение данных между перезагрузками.
// Внешняя сеть заблокирована — приложение обязано работать полностью офлайн.
const { chromium } = require("playwright");

const BASE = "http://127.0.0.1:8099";

let failures = 0;
function ok(label, condition, extra = "") {
  if (!condition) failures++;
  console.log(`${condition ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
}

(async () => {
  // Playwright в этом окружении ищет свою сборку, которой нет; берём ту,
  // что установлена в образе.
  const browser = await chromium.launch({
    executablePath: "/opt/pw-browsers/chromium-1194/chrome-linux/chrome",
  });
  const context = await browser.newContext({
    viewport: { width: 412, height: 915 },
    isMobile: true,
    hasTouch: true,
  });

  // Всё, что не наш локальный сервер, обрывается: имитируем отсутствие сети.
  await context.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(BASE) || url.startsWith("data:") || url.startsWith("blob:")) {
      return route.continue();
    }
    return route.abort();
  });

  const errors = [];
  const page = await context.newPage();
  page.on("pageerror", (e) =>
    errors.push(page.url().replace(BASE, "") + " :: " + String(e.message).slice(0, 160))
  );
  page.on("console", (m) => {
    if (m.type() === "error")
      errors.push(page.url().replace(BASE, "") + " :: " + String(m.text()).slice(0, 160));
  });

  const go = async (route) => {
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
  };

  // 1. Ключевые экраны открываются и не пустые.
  const ROUTES = [
    ["/", "главная"],
    ["/character", "лист персонажа"],
    ["/characters", "личный кабинет"],
    ["/inventory", "инвентарь"],
    ["/magic", "магия"],
    ["/combat", "бой"],
    ["/shop", "магазин"],
    ["/notes", "заметки"],
    ["/history", "история"],
    ["/development", "развитие"],
    ["/world/races", "мир: расы"],
    ["/search", "поиск"],
    ["/licenses", "лицензии"],
  ];
  for (const [route, label] of ROUTES) {
    await go(route);
    const len = await page.evaluate(() => document.body.innerText.length);
    // Экраны магии и боя без персонажа показывают короткое приглашение —
    // это нормальное состояние, содержимое проверяется ниже на живом персонаже.
    ok(`экран ${label}`, len > 100, `${len} симв.`);
  }

  // 2. Режим мастера на телефоне недоступен — интерфейс игроцкий.
  await go("/");
  const gmVisible = await page.evaluate(() =>
    document.body.innerText.includes("Режим мастера")
  );
  ok("режима мастера на телефоне нет", !gmVisible);
  const gmAvailable = await page.evaluate(() => location.protocol === "app:");
  ok("схема не настольная", gmAvailable === false);

  // 3. Создание персонажа: плитки расы и класса.
  await go("/characters");
  const created = await page.evaluate(async () => {
    const btn = [...document.querySelectorAll("button")]
      .find((b) => /Создать|Новый персонаж/i.test(b.innerText));
    if (!btn) return "нет кнопки создания";
    btn.click();
    return "ok";
  });
  ok("кнопка создания персонажа есть", created === "ok", created);

  // 4. Новые разделы последних этапов на месте.
  await go("/inventory");
  const inv = await page.evaluate(() => document.body.innerText);
  ok("инвентарь считает Bulk", inv.includes("Нагрузка"));
  ok("килограммов на экране нет", !inv.includes("Общий вес"));

  // 4a. С живым персонажем проверяем содержимое магии и боя.
  await go("/");
  await page.evaluate(() => {
    localStorage.setItem(
      "pfc-db:characters",
      JSON.stringify({
        hero: {
          id: "hero", name: "Мираэль", playerName: "", heritage: "Эльф",
          background: "", characterClass: "Волшебник", size: "Средний",
          alignment: "", traits: "", deity: "", level: 5, heroPoints: 0,
          strength: 10, dexterity: 14, constitution: 12,
          intelligence: 18, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 15, acBase: 10, acArmor: 0,
          acShield: 0, acBonus: 0, armorCheckPenalty: 0, armorType: "", shield: "",
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 38, hpMax: 38, hpCurrent: 38, hpTemp: 0, speed: 25, perception: 8,
          skills: [], feats: [], meleeAttacks: [], rangedAttacks: [],
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      })
    );
    localStorage.setItem(
      "pfc-db:inventory",
      JSON.stringify({
        st1: {
          id: "st1", name: "Посох Огненный шар", quantity: 1, weight: 0,
          price: 0, description: "", category: "magic_item", icon: "Sparkles",
          equipSlot: null, bulkTenths: 10,
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      })
    );
    localStorage.setItem(
      "pf2e_active_character",
      JSON.stringify({
        id: "hero", name: "Мираэль", heritage: "Эльф",
        characterClass: "Волшебник", level: 5,
      })
    );
  });

  await go("/magic");
  const magic = await page.evaluate(() => document.body.innerText);
  ok("магия: раздел источников", magic.includes("Источники-предметы"), magic.slice(0, 80));
  ok("магия: посох из инвентаря", magic.includes("Посох Огненный шар"));

  await go("/combat");
  const combat = await page.evaluate(() => document.body.innerText);
  ok("бой: экран собран", combat.includes("Раунд 1"), combat.slice(0, 80));
  const savedFight = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("rnr-combat") || "null")
  );
  ok("бой: записан в журнал", !!savedFight && savedFight.combats.length === 1);

  // 4b. Состояния персонажа — данные, а не строка: панель есть на листе, а
  // выставленное состояние сразу видно и входит в броски.
  await go("/character");
  const sheet = await page.evaluate(() => document.body.innerText);
  ok("лист: панель состояний", sheet.includes("СОСТОЯНИЯ") || sheet.includes("Состояния"),
    sheet.slice(0, 80));
  await page.evaluate(() => {
    localStorage.setItem(
      "rnr-conditions",
      JSON.stringify({ hero: [{ key: "frightened", value: 2 }] })
    );
  });
  await go("/character");
  const withCondition = await page.evaluate(() => document.body.innerText);
  ok("лист: состояние со значением видно",
    withCondition.includes("Напуган 2"), withCondition.slice(0, 80));
  ok("лист: состояние объясняет поправку",
    withCondition.includes("ко всем проверкам"), withCondition.slice(0, 80));
  await page.evaluate(() => localStorage.removeItem("rnr-conditions"));

  await go("/inventory");
  const invLive = await page.evaluate(() => document.body.innerText);
  // Груз у предмета подписан по-русски: английское «Bulk» ушло из интерфейса
  // ещё в fb25548, а эта проверка искала его до 12 сентября — и всё это время
  // падала, потому что APK собирают по просьбе, а не каждый раз.
  ok("инвентарь: Груз предмета показан", /Груз:/.test(invLive), invLive.slice(0, 80));
  ok("английского «Bulk» на экране нет", !/\bBulk\b/.test(invLive));

  // 4c. Наборы снаряжения — игроцкая мелочь, должна быть и на телефоне.
  await go("/inventory");
  const gear = await page.evaluate(() => document.body.innerText);
  ok("инвентарь: наборы снаряжения", gear.includes("Наборы снаряжения") &&
    gear.includes("Походный") && gear.includes("Боевой"), gear.slice(0, 80));

  // 5. Данные переживают перезагрузку (localStorage работает на этом origin).
  await go("/notes");
  await page.evaluate(() => localStorage.setItem("apk-check", "42"));
  await go("/character");
  const kept = await page.evaluate(() => localStorage.getItem("apk-check"));
  ok("localStorage переживает переходы", kept === "42", String(kept));

  // 6. Офлайн-API отвечает (перехватчик fetch поднялся).
  await go("/");
  const api = await page.evaluate(async () => {
    try {
      const res = await fetch("/api/characters");
      return res.status + ":" + typeof (await res.json());
    } catch (e) {
      return "ERR:" + e.message;
    }
  });
  ok("офлайн-API отвечает", api.startsWith("200"), api);

  // 7. Внешних запросов не было вообще.
  ok("ошибок в консоли нет", errors.length === 0, "\n" + errors.slice(0, 3).join("\n---\n"));

  await browser.close();
  console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => {
  console.error("СБОЙ:", e);
  process.exit(2);
});
