// Проверка журнала боёв: несколько боёв одновременно, возврат к любому,
// сохранность хода, завершение, перенос из старого хранилища.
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
  await new Promise((r) => setTimeout(r, 1100));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");
const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    // Кампания с двумя игроками и двумя заготовками.
    await js(win, `
      (function () {
        localStorage.setItem('rnr-app-mode', 'gm');
        localStorage.removeItem('rnr-battles');
        localStorage.removeItem('rnr-tracker');
        const goblin = {
          kind: 'creature', adjustment: 'NONE', count: 2,
          creature: { id: 'g', name: 'Гоблин', level: -1, traits: [], hp: 6, ac: 16, perception: 2 }
        };
        const mkEnc = (id, name) => ({
          id, name, entries: [goblin], partyLevel: 3, partySize: 2,
          difficulty: 'moderate', totalXp: 60, createdAt: '2026-01-01T00:00:00.000Z'
        });
        const mkMember = (id, ch) => ({
          id, playerName: 'Игрок', characterName: ch, ancestry: '', characterClass: '', level: 3, notes: ''
        });
        localStorage.setItem('rnr-gm', JSON.stringify({
          campaigns: [{
            id: 'c1', name: 'Гробница', summary: '', partyLevel: 3,
            members: [mkMember('m1','Мираэль'), mkMember('m2','Ксандр')],
            encounters: [mkEnc('e1','Засада у моста'), mkEnc('e2','Бой в подвале')],
            notes: [], archived: false,
            createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
          }],
          activeCampaignId: 'c1'
        }));
      })();
      true;
    `);

    // 1. Запуск первого боя.
    await go(win, "/gm/encounters");
    await js(win, `
      (function () {
        // Название заготовки лежит в поле ввода, а не в тексте элемента.
        const item = [...document.querySelectorAll("li")].find((li) => {
          const input = li.querySelector('input[aria-label="Название боя"]');
          return input && input.value === "Засада у моста";
        });
        item.querySelector('button:not([aria-label])').click();
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 1400));
    let journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    ok("первый бой попал в журнал", journal.battles.length === 1, String(journal.battles.length));
    ok("бой привязан к кампании", journal.battles[0].campaignId === "c1");
    const firstId = journal.currentId;
    ok("бой открыт", !!firstId);

    // 2. Двигаем бой: раунды и урон должны сохраниться.
    await clickText(win, "Следующий ход");
    await new Promise((r) => setTimeout(r, 300));
    await clickText(win, "Следующий ход");
    await new Promise((r) => setTimeout(r, 300));
    await clickText(win, "Следующий ход");
    await new Promise((r) => setTimeout(r, 300));
    await clickText(win, "Следующий ход");
    await new Promise((r) => setTimeout(r, 600));
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    const round1 = journal.battles.find((b) => b.id === firstId).state.round;
    ok("ход боя сохраняется", round1 > 1, `раунд ${round1}`);

    // 3. Второй бой не затирает первый — главное, чего раньше не хватало.
    await go(win, "/gm/encounters");
    await js(win, `
      (function () {
        const item = [...document.querySelectorAll("li")].find((li) => {
          const input = li.querySelector('input[aria-label="Название боя"]');
          return input && input.value === "Бой в подвале";
        });
        item.querySelector('button:not([aria-label])').click();
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 1400));
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    ok("в журнале два боя", journal.battles.length === 2, String(journal.battles.length));
    ok("открыт второй", journal.currentId !== firstId);
    ok("первый бой не потерял раунд",
      journal.battles.find((b) => b.id === firstId).state.round === round1);

    // 4. Переключатель на экране трекера.
    let body = await text(win);
    ok("виден список сохранённых боёв", body.includes("Сохранённые бои"));
    ok("в списке оба боя",
      body.includes("Засада у моста") && body.includes("Бой в подвале"));

    // 5. Возврат к первому бою.
    ok("кнопка возврата сработала", (await clickText(win, "Вернуться")) === true);
    await new Promise((r) => setTimeout(r, 1000));
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    ok("вернулись к первому бою", journal.currentId === firstId, journal.currentId);
    body = await text(win);
    ok("трекер показывает нужный бой", body.includes("Засада у моста"));
    ok("раунд восстановлен", body.includes(`Раунд ${round1}`), `ожидали Раунд ${round1}`);
    ok("игроки на месте", body.includes("Мираэль") && body.includes("Ксандр"));

    // 6. Бой переживает перезапуск экрана.
    await go(win, "/encounter/run");
    body = await text(win);
    ok("после перезагрузки бой открыт", body.includes("Засада у моста") && body.includes(`Раунд ${round1}`));

    // 7. Завершение боя: он остаётся в журнале, но закрывается.
    ok("кнопка завершения сработала", (await clickText(win, "Завершить")) === true);
    await new Promise((r) => setTimeout(r, 900));
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    ok("бой помечен завершённым",
      journal.battles.find((b) => b.id === firstId).status === "finished");
    ok("открытого боя нет", journal.currentId === null);
    ok("бой не удалён", journal.battles.length === 2);
    body = await text(win);
    ok("экран предлагает вернуться к сохранённым", body.includes("Сохранённые бои"));

    // 8. Возврат к завершённому бою возможен.
    ok("возврат к завершённому", (await clickText(win, "Вернуться")) === true);
    await new Promise((r) => setTimeout(r, 1000));
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    ok("завершённый бой снова открыт", journal.currentId !== null);

    // 9. Перенос боя из старого одиночного хранилища.
    await js(win, `
      (function () {
        localStorage.removeItem('rnr-battles');
        localStorage.setItem('rnr-tracker', JSON.stringify({
          id: 'enc-old', title: 'Старый бой', round: 5, turnIndex: 0,
          createdAt: '2026-01-01T00:00:00.000Z',
          order: [{ id: 'cr-1', baseName: 'Волк', name: 'Волк', kind: 'creature',
                    initiative: 12, hp: 9, hpMax: 9, conditions: [], dead: false }]
        }));
      })();
      true;
    `);
    await go(win, "/encounter/run");
    journal = await js(win, "JSON.parse(localStorage.getItem('rnr-battles'))");
    ok("старый бой перенесён в журнал", journal && journal.battles.length === 1,
      journal ? String(journal.battles.length) : "нет журнала");
    body = await text(win);
    ok("перенесённый бой открылся", body.includes("Старый бой") && body.includes("Раунд 5"));

    console.log("\nОшибки консоли:", errors.length);
    errors.slice(0, 8).forEach((e) => console.log("  " + String(e).slice(0, 180)));
    if (errors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.log("ИСКЛЮЧЕНИЕ:", e && e.message);
    app.exit(2);
  }
});
