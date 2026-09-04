// Снимает экраны в разных ширинах и темах: дизайн надо смотреть глазами,
// а не по разметке. Использование: xvfb-run npx electron shot.js
require("./main.js");
const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "shots");
const SIZES = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 900, height: 1000 },
  { name: "desktop", width: 1440, height: 900 },
];
const ROUTES = (process.env.SHOT_ROUTES || "/,/world,/shop,/gm/campaigns").split(",");
const THEMES = (process.env.SHOT_THEMES || "light").split(",");
const MODE = process.env.SHOT_MODE || "player";

async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("окно не появилось");
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function seed(mode, theme) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', ${JSON.stringify(mode)});
      localStorage.setItem('theme', ${JSON.stringify(theme)});
      document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)});
      const hero = {
        id: 'hero', name: 'Мираэль', playerName: 'Алексей', heritage: 'Эльф',
        background: '', characterClass: 'Следопыт', size: 'Средний',
        alignment: 'ХД', traits: '', deity: '', level: 5, heroPoints: 1,
        strength: 14, dexterity: 18, constitution: 12,
        intelligence: 10, wisdom: 16, charisma: 8,
        classDc: 21, initiative: 0, ac: 21, acBase: 10, acArmor: 2, acShield: 0,
        acBonus: 0, armorCheckPenalty: 0, armorType: 'Кожаный доспех', shield: '',
        fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
        reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
        will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
        hp: 58, hpMax: 58, hpCurrent: 41, hpTemp: 0, dying: 0, wounded: 0,
        speed: 25, perception: 12, skills: [], feats: [],
        meleeAttacks: [], rangedAttacks: [], spells: [], focuses: [],
        weaponProficiencies: [], armorProficiencies: [],
        updatedAt: '2026-01-01T00:00:00.000Z'
      };
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id: 'hero', name: 'Мираэль', heritage: 'Эльф',
        characterClass: 'Следопыт', level: 5
      }));
      const mk = (id, ch, cls) => ({ id, playerName: 'Игрок', characterName: ch,
        ancestry: '', characterClass: cls, level: 5, notes: '' });
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Гробница Забытого Короля',
          summary: 'Партия спускается в курганы за короной.',
          partyLevel: 5, xp: 320,
          members: [mk('m1','Мираэль','Следопыт'), mk('m2','Ксандр','Воин'),
                    mk('m3','Лира','Бард'), mk('m4','Гром','Варвар')],
          encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
      }));
    })(); true;
  `;
}

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const win = await waitForWindow();
  for (const theme of THEMES) {
    for (const size of SIZES) {
      win.setContentSize(size.width, size.height);
      await pause(300);
      for (const route of ROUTES) {
        // Переход может оборваться редиректом приложения — это не ошибка
        // снимка, поэтому просто продолжаем.
        const open = async (url) => {
          try {
            await win.loadURL(url);
          } catch {
            /* редирект или отменённая загрузка */
          }
        };
        await open(`app://roll-and-rune${route}`);
        await win.webContents.executeJavaScript(seed(MODE, theme));
        await open(`app://roll-and-rune${route}`);
        await pause(2600);
        const image = await win.webContents.capturePage();
        const file = path.join(
          OUT,
          `${theme}-${size.name}-${route.replace(/\//g, "_") || "_"}.png`,
        );
        fs.writeFileSync(file, image.toPNG());
        console.log("снято:", path.basename(file));
      }
    }
  }
  app.exit(0);
});
