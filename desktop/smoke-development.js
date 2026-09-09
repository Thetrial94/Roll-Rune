// Справочник развития: поиск, фильтры и требования у черт.
require("./main.js");
const { app, BrowserWindow } = require("electron");

let failures = 0;
const errors = [];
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
async function go(win, route) {
  await win.loadURL(`app://roll-and-rune${route}`);
  await pause(2000);
}
const type = (win, value) => js(win, `
  (function () {
    const i = document.querySelector('input[aria-label="Поиск черт"]');
    if (!i) return false;
    const set = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype, 'value').set;
    set.call(i, ${JSON.stringify(value)});
    i.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()
`);
const found = (win) => js(win, `
  (function () {
    const m = document.body.innerText.match(/Найдено:\\s*(\\d+)\\s*из\\s*(\\d+)/);
    return m ? [Number(m[1]), Number(m[2])] : null;
  })()
`);
const clickText = (win, label) => js(win, `
  (function () {
    const b = [...document.querySelectorAll("button")]
      .find((x) => x.innerText.trim() === ${JSON.stringify(label)});
    if (b) b.click();
    return !!b;
  })()
`);

/** Персонаж-следопыт 5 уровня: Атлетика обучен, Скрытность эксперт. */
function seed() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'player');
      const skills = [
        { name: 'Атлетика', total: 8, proficiencyLevel: 'trained', ability: 2, item: 0, temp: 0 },
        { name: 'Скрытность', total: 11, proficiencyLevel: 'expert', ability: 4, item: 0, temp: 0 },
        { name: 'Медицина', total: 0, proficiencyLevel: 'untrained', ability: 2, item: 0, temp: 0 }
      ];
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero: {
        id:'hero', name:'Ксандр', playerName:'', heritage:'Человек', background:'',
        characterClass:'Следопыт', size:'Средний', alignment:'', traits:'', deity:'',
        level:5, heroPoints:1, strength:14, dexterity:18, constitution:14,
        intelligence:10, wisdom:14, charisma:10, classDc:19, initiative:9,
        ac:21, acBase:10, acArmor:2, acShield:0, acBonus:0, armorCheckPenalty:0,
        armorType:'', shield:'', fortitude:11, fortitudeBase:0, fortitudeAbility:2,
        fortitudeItem:0, fortitudeTemp:0, reflex:13, reflexBase:0, reflexAbility:4,
        reflexItem:0, reflexTemp:0, will:11, willBase:0, willAbility:2, willItem:0,
        willTemp:0, hp:58, hpMax:58, hpCurrent:58, hpTemp:0, dying:0, wounded:0,
        speed:25, perception:11, senses:'', resistances:'', immunities:'',
        conditions:'', speedTypes:'', skills, feats:[], meleeAttacks:[],
        rangedAttacks:[], weaponProficiencies:[], armorProficiencies:[],
        spells:[], focuses:[], spellDc:0, spellSlots:{}, languages:'Общий',
        updatedAt:'2026-01-01T00:00:00.000Z' } }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id:'hero', name:'Ксандр', heritage:'Человек', characterClass:'Следопыт',
        level:5, skills }));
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
    await js(win, seed());
    await go(win, "/development");

    /* --- 1. Требования видны на карточке --- */
    let body = await text(win);
    ok("экран открылся", body.includes("Развитие"));
    ok("у черты навыка написан нужный навык и ранг",
      /Акробатика — обучен|Атлетика — обучен|Скрытность — обучен/.test(body),
      body.slice(0, 60).replace(/\n/g, " "));

    /* --- 2. Поиск --- */
    const all = await found(win);
    ok("счётчик есть", Array.isArray(all), JSON.stringify(all));
    ok("поле поиска есть", await type(win, "кошач"));
    await pause(700);
    body = await text(win);
    ok("поиск нашёл черту", body.includes("Кошачье падение"));
    const narrowed = await found(win);
    ok("поиск сузил список", narrowed && narrowed[0] < all[0],
      JSON.stringify(narrowed));

    ok("поиск понимает английское название", await type(win, "Cat Fall"));
    await pause(700);
    ok("и находит по нему", (await text(win)).includes("Кошачье падение"));

    await type(win, "");
    await pause(600);

    /* --- 3. Фильтр «можно взять» --- */
    ok("кнопка фильтра есть",
      await clickText(win, "Можно взять на моём уровне"));
    await pause(900);
    const avail = await found(win);
    ok("фильтр сузил список", avail && avail[0] < all[0],
      JSON.stringify(avail));
    body = await text(win);
    ok("недоступного в списке нет", !body.includes("Недоступно"));

    /* --- 4. Требование по навыку работает --- */
    await clickText(win, "Можно взять на моём уровне");
    await pause(600);
    await type(win, "Боевая медицина");
    await pause(800);
    body = await text(win);
    ok("черта по неизученному навыку помечена",
      /требуется Медицина — обучен/.test(body),
      body.slice(Math.max(0, body.indexOf("Боевая медицина")),
        body.indexOf("Боевая медицина") + 120).replace(/\n/g, " "));

    // Была «Быстрая скрытность» — черта, которой в книге нет: выдуманный
    // двойник «Стремительной скрытности», да ещё и первого уровня вместо
    // седьмого. Взят «Опытный контрабандист» — настоящая черта Скрытности
    // первого уровня.
    await type(win, "Опытный контрабандист");
    await pause(800);
    body = await text(win);
    ok("черта по изученному навыку доступна",
      body.includes("Можно взять"),
      body.slice(Math.max(0, body.indexOf("Опытный контрабандист")),
        body.indexOf("Опытный контрабандист") + 120).replace(/\n/g, " "));

    /* --- 4б. Требование по классовому выбору --- */
    // Бард с музой-загадкой: черты маэстро ему не годятся, и справочник
    // должен сказать об этом словами, а не молчать.
    await js(win, `
      (function () {
        const skills = [];
        const hero = JSON.parse(localStorage.getItem('pfc-db:characters')).hero;
        hero.characterClass = 'Бард';
        hero.classChoices = { 'bard-muse': 'muse-enigma' };
        localStorage.setItem('pfc-db:characters', JSON.stringify({ hero }));
        localStorage.setItem('pf2e_active_character', JSON.stringify({
          id: 'hero', name: hero.name, heritage: hero.heritage,
          characterClass: 'Бард', level: hero.level, skills,
          classChoices: hero.classChoices
        }));
      })(); true;
    `);
    await go(win, "/development");
    await type(win, "Длящаяся композиция");
    await pause(900);
    body = await text(win);
    ok("черта чужой музы помечена требованием",
      /нужна муза: маэстро/i.test(body),
      body.slice(Math.max(0, body.indexOf("Длящаяся композиция")),
        body.indexOf("Длящаяся композиция") + 160).replace(/\n/g, " "));

    await type(win, "Знания барда");
    await pause(900);
    body = await text(win);
    ok("черта своей музы доступна", body.includes("Можно взять"),
      body.slice(Math.max(0, body.indexOf("Знания барда")),
        body.indexOf("Знания барда") + 160).replace(/\n/g, " "));

    /* --- 4б. Расовые цепочки: требование по другой черте видно на карточке --- */
    // До сверки 5 сентября у четырёхсот расовых черт не было ни одного
    // требования: «Всеобщее долголетие» выглядело доступным тому, кто не брал
    // предыдущую ступень.
    await type(win, "Всеобщее долголетие");
    await pause(900);
    body = await text(win);
    ok("расовая ступень называет свою базовую черту",
      body.includes("Черта: Долголетие эксперта"),
      body.slice(Math.max(0, body.indexOf("Всеобщее долголетие")),
        body.indexOf("Всеобщее долголетие") + 200).replace(/\n/g, " "));

    // 8 сентября аазимар приведён к legacy: «любая из трёх линейных черт»
    // осталась только у «Призыва небесной родни», а у каждой магии крови
    // требование своё. Проверка ходила за старым «или/или» и мимо неё.
    await type(win, "Ангельская магия");
    await pause(900);
    body = await text(win);
    ok("магия крови требует свою линейную черту",
      /Черта: Родич ангела/.test(body),
      body.slice(Math.max(0, body.indexOf("Ангельская магия")),
        body.indexOf("Ангельская магия") + 220).replace(/\n/g, " "));

    await type(win, "Призвать небесную родню");
    await pause(900);
    body = await text(win);
    ok("«любая из» осталась там, где она в книге",
      /Родич ангела или/.test(body),
      body.slice(Math.max(0, body.indexOf("Призвать небесную родню")),
        body.indexOf("Призвать небесную родню") + 260).replace(/\n/g, " "));

    await type(win, "Жестокие ловушки");
    await pause(900);
    body = await text(win);
    ok("расовая черта называет нужный навык и ранг",
      body.includes("Изготовление — эксперт"),
      body.slice(Math.max(0, body.indexOf("Жестокие ловушки")),
        body.indexOf("Жестокие ловушки") + 200).replace(/\n/g, " "));

    await type(win, "");
    await pause(500);

    /* --- 5. Мастер повышения не предлагает недоступное --- */
    await type(win, "");
    await pause(500);
    await go(win, "/character/edit");
    await clickText(win, "Повысить уровень");
    await pause(1200);
    const nextDisabled = () => js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.trim().startsWith("Далее"));
        return b ? b.disabled : null;
      })()
    `);
    for (let i = 0; i < 18; i++) {
      const t = await text(win);
      if (t.includes("Талант навыка")) break;
      if ((await nextDisabled()) === true) {
        // Шаг требует выбора — берём первый предложенный вариант.
        const picked = await js(win, `
          (function () {
            const dlg = document.querySelector('[role=dialog]') || document.body;
            const btn = [...dlg.querySelectorAll("button")].find((b) => {
              const t = b.innerText.trim();
              return t && !t.startsWith("Далее") && !t.startsWith("Назад") &&
                !t.startsWith("Отмена") && !b.disabled && b.offsetParent !== null;
            });
            if (btn) btn.click();
            return btn ? btn.innerText.trim().slice(0, 24) : null;
          })()
        `);
        if (picked === null) break;
        await pause(400);
        continue;
      }
      if (!(await clickText(win, "Далее"))) break;
      await pause(600);
    }
    body = await text(win);
    ok("мастер дошёл до таланта навыка", body.includes("Талант навыка"));
    ok("мастер честно говорит, что часть черт скрыта",
      /Скрыто черт: \d+/.test(body),
      body.slice(Math.max(0, body.indexOf("Скрыто")), body.indexOf("Скрыто") + 90).replace(/\n/g, " "));
    ok("«Боевой медицины» в списке нет: Медицина не изучена",
      !body.includes("Боевая медицина"));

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
