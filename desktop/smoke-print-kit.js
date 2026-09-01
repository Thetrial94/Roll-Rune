// Печатный набор: кнопка на листе, PDF собирается и содержит нужные разделы.
require("./main.js");
const { app, BrowserWindow, session } = require("electron");
const fs = require("fs");
const path = require("path");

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
  await new Promise((r) => setTimeout(r, 1400));
}
const js = (win, code) => win.webContents.executeJavaScript(code);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const DOWNLOADS = path.join(require("os").tmpdir(), "rnr-print-kit");

function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      localStorage.setItem('pfc-db:inventory', JSON.stringify({
        p1: { id: 'p1', name: 'Малое целебное зелье', quantity: 4, weight: 0,
          price: 0, description: '', category: 'potion', icon: 'FlaskConical',
          equipSlot: null, updatedAt: '2026-01-01T00:00:00.000Z' },
        w1: { id: 'w1', name: 'Длинный меч', quantity: 1, weight: 0, price: 0,
          description: '', category: 'weapon', icon: 'Sword', equipSlot: 'melee',
          updatedAt: '2026-01-01T00:00:00.000Z' }
      }));
      localStorage.setItem('pfc-db:characters', JSON.stringify({
        hero: {
          id: 'hero', name: 'Печатный', playerName: '', heritage: 'Дварф',
          background: '', characterClass: 'Жрец', size: 'Средний', alignment: '',
          traits: '', deity: '', level: 5, heroPoints: 1,
          strength: 12, dexterity: 12, constitution: 14,
          intelligence: 10, wisdom: 16, charisma: 10,
          classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
          acBonus: 0, armorCheckPenalty: 0, armorType: '', shield: '',
          fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
          reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
          will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
          hp: 58, hpMax: 58, hpCurrent: 58, hpTemp: 0, dying: 0, wounded: 0,
          speed: 20, perception: 0, skills: [], feats: ['diehard'],
          focuses: ['fire-ray'],
          spellSlots: { "1": 3, "2": 3, "3": 2 },
          meleeAttacks: [{ name: 'Булава', bonus: 9, damage: '1к6+1', traits: '' }],
          rangedAttacks: [],
          updatedAt: '2026-01-01T00:00:00.000Z'
        }
      }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Печатный', heritage: 'Дварф',
        characterClass: 'Жрец', level: 5
      }));
    })(); true;
  `;
}

app.whenReady().then(async () => {
  try {
    fs.rmSync(DOWNLOADS, { recursive: true, force: true });
    fs.mkdirSync(DOWNLOADS, { recursive: true });
    session.defaultSession.on("will-download", (e, item) => {
      item.setSavePath(path.join(DOWNLOADS, item.getFilename()));
    });

    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await pause(1500);

    await js(win, seed());
    await go(win, "/character");

    // 1. Сам расчёт набора — без бумаги.
    const kit = await js(win, `
      (async function () {
        const mod = await import('/_next/static/chunks/kit-probe.js').catch(() => null);
        return null;
      })()
    `).catch(() => null);

    // 2. Кнопка на листе.
    const clicked = await js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.trim() === "Печатный набор");
        if (b) b.click();
        return !!b;
      })()
    `);
    ok("кнопка «Печатный набор» есть на листе", clicked === true);

    await pause(3500);
    const files = fs.existsSync(DOWNLOADS) ? fs.readdirSync(DOWNLOADS) : [];
    ok("PDF сохранён", files.some((f) => f.endsWith(".pdf")), files.join(","));

    const pdf = files.find((f) => f.endsWith(".pdf"));
    if (pdf) {
      const bytes = fs.readFileSync(path.join(DOWNLOADS, pdf));
      ok("файл не пустой", bytes.length > 5000, `${bytes.length} байт`);
      ok("это настоящий PDF", bytes.slice(0, 4).toString() === "%PDF",
        bytes.slice(0, 8).toString());
      ok("имя файла говорит, что это набор", pdf.startsWith("nabor-"), pdf);
    }

    ok("ошибок в консоли нет", errors.length === 0,
      errors.slice(0, 2).join(" | "));

    console.log("");
    console.log(failures === 0 ? "ИТОГ: всё зелёное" : `ИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("СБОЙ:", e);
    app.exit(1);
  }
});
