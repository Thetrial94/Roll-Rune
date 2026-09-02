// Ритуалы: отдельный экран, фильтры, книжные поля и то, что ритуал не попал
// в подготовку заклинаний.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
const ok = (label, cond, extra = "") => {
  if (!cond) failures++;
  console.log(`${cond ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
};

async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("окно не появилось");
}
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await new Promise((r) => setTimeout(r, 1600));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Чипы «Все» есть и у круга, и у навыка, поэтому ищем в нужной строке. */
const clickChip = (win, row, label) => js(win, `
  (function () {
    const labels = [...document.querySelectorAll("span")]
      .filter((x) => x.innerText.trim() === ${JSON.stringify(row)});
    if (!labels.length) return false;
    const box = labels[0].parentElement;
    const b = [...box.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

/** Сколько карточек ритуалов сейчас на экране. */
const cardCount = (win) => js(win, `
  document.querySelectorAll('[data-testid^="ritual-"]').length
`);
const hasCard = (win, id) => js(win, `
  !!document.querySelector('[data-testid="ritual-' + ${JSON.stringify("")} + ${JSON.stringify(id)} + '"]')
`);

function seedFighter() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Подопытный', playerName: '', heritage: 'Человек',
          background: '', characterClass: 'Воин', size: 'Средний', alignment: '',
          traits: '', deity: '', level: 8, heroPoints: 0,
          strength: 16, dexterity: 12, constitution: 12,
          intelligence: 10, wisdom: 10, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 80, hpMax: 80, hpCurrent: 80, hpTemp: 0, dying: 0, wounded: 0,
          speed: 25, perception: 0, skills: [], feats: [],
          meleeAttacks: [], rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Подопытный', heritage: 'Человек',
        characterClass: 'Воин', level: 8
      }));
    })(); true;
  `;
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);
    await js(win, seedFighter());

    /* --- 1. Экран открывается и показывает ритуалы --- */
    await go(win, "/rituals");
    let body = await text(win);
    ok("«Воскрешение» на экране", body.includes("Воскрешение"));
    ok("«Создание нежити» на экране", body.includes("Создание нежити"));
    ok("«Потусторонний слуга» на экране", body.includes("Потусторонний слуга"));

    /* --- 2. Книжные поля рядом с названием --- */
    ok("видна основная проверка", body.includes("Основная проверка"),
      body.slice(body.indexOf("Основная проверка"), body.indexOf("Основная проверка") + 60));
    ok("видно время проведения", body.includes("Проведение"));
    ok("видны помощники", body.includes("Помощники"));
    ok("видны расходы", body.includes("Расходы"));
    ok("у воскрешения указаны алмазы",
      /алмазы на 75 зм/.test(body));

    const total = await js(win, `
      (function () {
        const m = document.body.innerText.match(/Найдено:\\s*(\\d+)\\s*из\\s*(\\d+)/);
        return m ? [Number(m[1]), Number(m[2])] : null;
      })()
    `);
    ok("счётчик показывает всё", total && total[0] === total[1] && total[0] >= 20,
      JSON.stringify(total));

    /* --- 3. Фильтр по навыку --- */
    ok("чип «Природа» есть",
      (await clickChip(win, "Навык:", "Природа")) === true);
    await pause(700);
    ok("остались природные ритуалы", await hasCard(win, "plant-growth"));
    // Проверяем по карточкам, а не по тексту страницы: слово «Воскрешение»
    // стоит ещё и в подзаголовке экрана и осталось бы при любом фильтре.
    ok("религиозные ушли", !(await hasCard(win, "resurrect")));

    /* --- 4. Сброс фильтра --- */
    await clickChip(win, "Навык:", "Все");
    await pause(700);
    ok("после сброса всё вернулось", await hasCard(win, "resurrect"));

    /* --- 5. Поиск --- */
    await js(win, `
      (function () {
        const i = document.querySelector('input[placeholder="Поиск ритуалов..."]');
        const set = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value').set;
        set.call(i, 'нежит');
        i.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      })()
    `);
    await pause(700);
    ok("поиск нашёл создание нежити", await hasCard(win, "create-undead"));
    ok("поиск отсеял лишнее", !(await hasCard(win, "plant-growth")));
    ok("в выдаче поиска остались единицы", (await cardCount(win)) <= 3,
      String(await cardCount(win)));

    /* --- 6. Воину, у которого нет заклинаний, ритуалы всё равно доступны --- */
    await go(win, "/magic");
    body = await text(win);
    ok("воину сказано про ритуалы", body.includes("Ритуалы"),
      body.slice(0, 100));

    /* --- 7. Ритуал не подменяет заклинание --- */
    await go(win, "/search");
    await js(win, `
      (function () {
        // Поле поиска — по подсказке: первым в разметке идёт не оно.
        const i = [...document.querySelectorAll('input')]
          .find((x) => (x.placeholder || '').includes('ритуал'));
        const set = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value').set;
        set.call(i, 'Воскрешение');
        i.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      })()
    `);
    await pause(900);
    body = await text(win);
    ok("поиск по контенту знает про ритуал", body.includes("Воскрешение"));
    ok("и относит его к ритуалам, а не к заклинаниям",
      /Ритуал\s*5/.test(body), body.slice(body.indexOf("Воскрешение"), body.indexOf("Воскрешение") + 80));

    console.log("");
    console.log("Ошибки консоли:", errors.length);
    errors.slice(0, 5).forEach((e) => console.log("  ", e));
    if (errors.length) failures++;
    console.log("");
    console.log(failures ? `ИТОГ: провалов ${failures}` : "ИТОГ: всё зелёное");
  } catch (e) {
    console.log("ОШИБКА:", e.message);
    failures++;
  }
  app.quit();
});
