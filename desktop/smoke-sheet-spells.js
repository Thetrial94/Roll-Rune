// Лист персонажа: заклинания и фокусы раскрываются подробностями, а выгрузка
// PDF говорит, куда делся файл.
require("./main.js");
const { app, BrowserWindow, session } = require("electron");

let failures = 0;
const errors = [];
const downloads = [];
const ok = (l, c, e = "") => {
  if (!c) failures++;
  console.log(`${c ? "OK  " : "FAIL"} ${l}${e ? " — " + e : ""}`);
};
async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("окно не появилось");
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero: {
        id:'hero', name:'Мирра', playerName:'', heritage:'Эльф', background:'',
        characterClass:'Друид', size:'Средний', alignment:'', traits:'', deity:'',
        level:7, heroPoints:1, strength:10, dexterity:14, constitution:12,
        intelligence:12, wisdom:18, charisma:10, classDc:24, initiative:9,
        ac:20, acBase:10, acArmor:2, acShield:0, acBonus:0, armorCheckPenalty:0,
        armorType:'', shield:'', fortitude:12, fortitudeBase:0, fortitudeAbility:1,
        fortitudeItem:0, fortitudeTemp:0, reflex:13, reflexBase:0, reflexAbility:2,
        reflexItem:0, reflexTemp:0, will:16, willBase:0, willAbility:4, willItem:0,
        willTemp:0, hp:70, hpMax:70, hpCurrent:70, hpTemp:0, dying:0, wounded:0,
        speed:25, perception:14, senses:'', resistances:'', immunities:'',
        conditions:'', speedTypes:'', skills:[], feats:[], meleeAttacks:[],
        rangedAttacks:[], weaponProficiencies:[], armorProficiencies:[],
        spells:['fireball','heal'], focuses:['wild-morph'],
        spellDc:24, spellSlots:{'1':3,'2':3}, languages:'Общий',
        updatedAt:'2026-01-01T00:00:00.000Z' } }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id:'hero', name:'Мирра', heritage:'Эльф', characterClass:'Друид', level:7 }));
    })(); true;
  `;
}

/** Раскрывает строку с заданным названием и возвращает текст подробностей. */
async function expand(win, name) {
  const clicked = await js(win, `
    (function () {
      const b = [...document.querySelectorAll('button[aria-expanded]')]
        .find((x) => x.innerText.includes(${JSON.stringify(name)}));
      if (!b) return false;
      b.scrollIntoView({ block: "center" });
      b.click();
      return true;
    })()
  `);
  if (!clicked) return null;
  // React перерисовывает строку не мгновенно: читать сразу после клика рано.
  await pause(700);
  return js(win, `
    (function () {
      const b = [...document.querySelectorAll('button[aria-expanded="true"]')]
        .find((x) => x.innerText.includes(${JSON.stringify(name)}));
      return b && b.parentElement
        ? b.parentElement.innerText.replace(/\\n+/g, " ")
        : "";
    })()
  `);
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    session.defaultSession.on("will-download", (e, item) => {
      downloads.push(item.getFilename());
    });
    await pause(1500);
    await js(win, seed());
    await win.loadURL("app://roll-and-rune/character");
    await pause(2500);

    /* --- 1. Заклинание раскрывается подробностями --- */
    const fireball = await expand(win, "Огненный шар");
    ok("строка заклинания раскрылась", fireball !== null);
    ok("видна дистанция", /Дистанция/.test(fireball || ""),
      (fireball || "").slice(0, 90));
    ok("видна область", /Область/.test(fireball || ""));
    ok("виден спасбросок", /Спасбросок/.test(fireball || ""));
    ok("видна традиция", /первобытная|мистическая/.test(fireball || ""));

    /* --- 2. Фокус раскрывается так же --- */
    const focus = await expand(win, "Дикая метаморфоза");
    ok("строка фокуса раскрылась", focus !== null);
    ok("у фокуса есть подробности",
      (focus || "").length > 60, (focus || "").slice(0, 80));

    /* --- 3. Свёрнутая строка показывает круг и действия --- */
    const collapsed = await js(win, `
      (function () {
        const b = [...document.querySelectorAll('button[aria-expanded]')]
          .find((x) => x.innerText.includes("Излечение"));
        return b ? b.innerText.replace(/\\n+/g, " ") : null;
      })()
    `);
    ok("в свёрнутом виде виден круг", /круг|кантрип/.test(collapsed || ""),
      collapsed || "");

    /* --- 4. Выгрузка PDF сообщает о себе --- */
    await js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.trim().includes("Экспорт в PDF"));
        if (b) b.click();
        return !!b;
      })()
    `);
    await pause(3000);
    const body = await text(win);
    ok("файл действительно сохранён", downloads.length > 0,
      downloads.join(", "));
    ok("на экране написано, куда он делся",
      /PDF сохранён/.test(body),
      body.split("\n").filter((l) => l.includes("PDF")).join(" | "));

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
