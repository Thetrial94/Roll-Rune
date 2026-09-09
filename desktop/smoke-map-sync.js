// Карта и трекер в обе стороны: урон по фишке доходит до участника боя,
// а изменения в трекере видны на карте.
require("./main.js");

const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];

function ok(label, condition, extra = "") {
  if (!condition) failures++;
  console.log(`${condition ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
}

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
  await new Promise((r) => setTimeout(r, 1400));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const clickTextNow = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);
const clickAriaNow = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

/**
 * Правая колонка карты разложена по вкладкам, поэтому нужной кнопки может не
 * быть на экране прямо сейчас. Обходим вкладки, пока кнопка не найдётся: набор
 * так не зависит от того, какая вкладка открыта по умолчанию.
 */
async function openTab(win, label) {
  return js(win, `
    (function () {
      const t = [...document.querySelectorAll('[data-testid="map-panel-tabs"] [role="tab"]')]
        .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
      if (t) t.click();
      return !!t;
    })()
  `);
}

async function acrossTabs(win, attempt) {
  if (await attempt()) return true;
  const tabs = await js(win, `
    [...document.querySelectorAll('[data-testid="map-panel-tabs"] [role="tab"]')]
      .map((t) => t.innerText.trim())
  `);
  for (const name of tabs) {
    await openTab(win, name);
    await new Promise((r) => setTimeout(r, 250));
    if (await attempt()) return true;
  }
  return false;
}

const clickText = (win, label) => acrossTabs(win, () => clickTextNow(win, label));
const clickAria = (win, label) => acrossTabs(win, () => clickAriaNow(win, label));
const maps = (win) =>
  js(win, "JSON.parse(localStorage.getItem('rnr-maps') || 'null')");
const battles = (win) =>
  js(win, "JSON.parse(localStorage.getItem('rnr-battles') || 'null')");

const combatant = async (win, id) => {
  const state = await battles(win);
  return state.battles[0].state.order.find((c) => c.id === id);
};
const tokenOf = async (win, combatantId) => {
  const state = await maps(win);
  return state.maps[0].tokens.find((t) => t.combatantId === combatantId);
};

/** Выбор фишки: нажатие по ней открывает панель справа. */
const selectToken = (win, tokenId) => js(win, `
  (function () {
    const g = document.querySelector('[data-testid="token-${tokenId}"]');
    if (!g) return false;
    const box = g.getBoundingClientRect();
    const opts = {
      bubbles: true, pointerId: 1, isPrimary: true, button: 0,
      clientX: box.left + box.width / 2, clientY: box.top + box.height / 2
    };
    g.dispatchEvent(new PointerEvent("pointerdown", opts));
    g.dispatchEvent(new PointerEvent("pointerup", opts));
    return true;
  })()
`);

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.removeItem('rnr-maps');
      const mk = (id, ch) => ({
        id, playerName: 'Игрок', characterName: ch, ancestry: '', characterClass: '',
        level: 3, notes: ''
      });
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Гробница', summary: '', partyLevel: 3, xp: 0,
          members: [mk('m1','Мираэль')],
          encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
      }));
      const c = (cid, name, kind, hp) => ({
        id: cid, baseName: name, name, kind, initiative: 10,
        hp, hpMax: hp, conditions: [], dead: false
      });
      localStorage.setItem('rnr-battles', JSON.stringify({
        battles: [{
          id: 'b1', campaignId: 'c1', title: 'Бой в склепе',
          state: { id: 'enc-1', title: 'Бой в склепе', round: 1, turnIndex: 0,
                   createdAt: '2026-01-01T00:00:00.000Z',
                   order: [c('p1','Мираэль','player',30),
                           c('g1','Гоблин','creature',20)] },
          xpAward: 0, status: 'active',
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        currentId: 'b1'
      }));
    })();
    true;
  `;
}

/** Правит хиты участника прямо в хранилище — как будто мастер бил в трекере. */
const setTrackerHp = (win, id, hp, dead = false) => js(win, `
  (function () {
    const state = JSON.parse(localStorage.getItem('rnr-battles'));
    const battle = state.battles[0];
    battle.state = {
      ...battle.state,
      order: battle.state.order.map((c) =>
        c.id === ${JSON.stringify(id)} ? { ...c, hp: ${hp}, dead: ${dead} } : c)
    };
    localStorage.setItem('rnr-battles', JSON.stringify(state));
    window.dispatchEvent(new StorageEvent('storage', { key: 'rnr-battles' }));
    return true;
  })()
`);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    await js(win, seed());
    await go(win, "/gm/maps");

    ok("карта создана", (await clickText(win, "Пустая карта")) === true);
    await new Promise((r) => setTimeout(r, 900));
    ok("фишки из боя поставлены",
      (await clickText(win, "Из текущего боя")) === true);
    await new Promise((r) => setTimeout(r, 900));

    let goblinToken = await tokenOf(win, "g1");
    ok("фишка гоблина связана с участником", !!goblinToken,
      JSON.stringify(goblinToken));
    ok("хиты переехали на фишку", goblinToken.hp === 20,
      String(goblinToken.hp));

    let body = await text(win);
    ok("связь объяснена на экране",
      body.includes("Связано с боем фишек: 2"), body.slice(0, 120));

    /* --- 1. Карта → трекер --- */
    ok("фишка выбрана", (await selectToken(win, goblinToken.id)) === true);
    await new Promise((r) => setTimeout(r, 700));
    body = await text(win);
    ok("панель показывает связь с трекером",
      body.includes("связана с трекером"), body.slice(0, 120));

    ok("урон нанесён на карте",
      (await clickAria(win, "Урон 5: Гоблин")) === true);
    await new Promise((r) => setTimeout(r, 900));
    goblinToken = await tokenOf(win, "g1");
    ok("хиты фишки уменьшились", goblinToken.hp === 15, String(goblinToken.hp));
    let goblin = await combatant(win, "g1");
    ok("урон дошёл до трекера", goblin.hp === 15, String(goblin.hp));

    await clickAria(win, "Урон 10: Гоблин");
    await new Promise((r) => setTimeout(r, 900));
    await clickAria(win, "Урон 5: Гоблин");
    await new Promise((r) => setTimeout(r, 900));
    goblin = await combatant(win, "g1");
    ok("на нуле хитов участник помечен павшим",
      goblin.hp === 0 && goblin.dead === true,
      `${goblin.hp} / ${goblin.dead}`);

    ok("лечение на карте вернуло в строй",
      (await clickAria(win, "Вылечить 5: Гоблин")) === true);
    await new Promise((r) => setTimeout(r, 900));
    goblin = await combatant(win, "g1");
    ok("хиты вернулись и в трекер", goblin.hp === 5 && goblin.dead === false,
      `${goblin.hp} / ${goblin.dead}`);

    /* --- 2. Трекер → карта --- */
    await setTrackerHp(win, "g1", 12);
    await new Promise((r) => setTimeout(r, 1000));
    goblinToken = await tokenOf(win, "g1");
    ok("правка в трекере видна на фишке", goblinToken.hp === 12,
      String(goblinToken.hp));

    await setTrackerHp(win, "g1", 0, true);
    await new Promise((r) => setTimeout(r, 1000));
    goblinToken = await tokenOf(win, "g1");
    ok("павший в трекере помечен и на карте",
      goblinToken.hp === 0 && goblinToken.dead === true,
      `${goblinToken.hp} / ${goblinToken.dead}`);

    await setTrackerHp(win, "g1", 20, false);
    await new Promise((r) => setTimeout(r, 1000));
    goblinToken = await tokenOf(win, "g1");
    ok("оживший в трекере ожил и на карте",
      goblinToken.hp === 20 && goblinToken.dead === false,
      `${goblinToken.hp} / ${goblinToken.dead}`);

    /* --- 3. Своя фишка живёт отдельно --- */
    await js(win, `
      (function () {
        const input = document.querySelector('input[aria-label="Название фишки"]');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, "Ловушка");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 900));
    let saved = await maps(win);
    const loose = saved.maps[0].tokens.find((t) => t.name === "Ловушка");
    ok("своя фишка добавлена", !!loose);
    ok("своя фишка не связана с боем", loose && !loose.combatantId,
      JSON.stringify(loose && loose.combatantId));

    await setTrackerHp(win, "p1", 7);
    await new Promise((r) => setTimeout(r, 900));
    saved = await maps(win);
    const stillLoose = saved.maps[0].tokens.find((t) => t.name === "Ловушка");
    ok("чужая правка своей фишки не касается",
      stillLoose && stillLoose.hp === undefined,
      JSON.stringify(stillLoose && stillLoose.hp));
    const heroToken = await tokenOf(win, "p1");
    ok("хиты игрока тоже доходят до карты", heroToken.hp === 7,
      String(heroToken.hp));

    /* --- 4. Связь переживает перезагрузку экрана --- */
    await go(win, "/gm");
    await setTrackerHp(win, "g1", 3);
    await go(win, "/gm/maps");
    await new Promise((r) => setTimeout(r, 1000));
    goblinToken = await tokenOf(win, "g1");
    ok("после возврата на экран карта догоняет трекер",
      goblinToken.hp === 3, String(goblinToken.hp));

    await js(win, `
      (function () {
        localStorage.removeItem('rnr-maps');
        localStorage.removeItem('rnr-battles');
        localStorage.removeItem('rnr-gm');
      })();
      true;
    `);

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 8).forEach((e) => console.log("  " + String(e).slice(0, 180)));
    if (errors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.error("СБОЙ:", e);
    app.exit(1);
  }
});
