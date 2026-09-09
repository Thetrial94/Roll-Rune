// Стол: мастер выкладывает карту, игрок открывает её по коду.
//
// Проверяется главное — что игрок видит то же поле, но без мастерских
// сведений: фишка под туманом к нему не уезжает, хиты противника тоже.
//
// Сервер поднимается заранее, его адрес приходит в переменной SYNC_SERVER.
require("./main.js");

const { app, BrowserWindow } = require("electron");

const SERVER = process.env.SYNC_SERVER || "http://127.0.0.1:3220";
// Свой аккаунт на каждый набор: наборы гоняются подряд по одному серверу,
// и на общем аккаунте версии документов росли от чужих прогонов — проверка
// «версия первая» падала не по делу.
const EMAIL = process.env.SYNC_EMAIL || "table@test.ru";
const PASSWORD = "parol12345";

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
  await new Promise((r) => setTimeout(r, 1600));
}

const js = (win, code) => win.webContents.executeJavaScript(code);
const text = (win) => js(win, "document.body.innerText");

const setInput = (win, id, value) => js(win, `
  (function () {
    const input = document.getElementById(${JSON.stringify(id)});
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  })()
`);

const click = (win, testid) => js(win, `
  (function () {
    const b = document.querySelector('[data-testid=' + ${JSON.stringify(JSON.stringify(testid))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

const clickAria = (win, label) => js(win, `
  (function () {
    const b = document.querySelector('button[aria-label=' + ${JSON.stringify(JSON.stringify(label))} + ']');
    if (b) b.click();
    return !!b;
  })()
`);

const testid = (win, id) => js(win, `
  (function () {
    const el = document.querySelector('[data-testid=' + ${JSON.stringify(JSON.stringify(id))} + ']');
    return el ? el.innerText.trim() : null;
  })()
`);

/** Карта мастера: открытый герой, спрятанная туманом засада и тролль с хитами. */
function seedMap() {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', 'gm');
      localStorage.removeItem('rnr-table-host');
      localStorage.removeItem('rnr-table-guest');
      localStorage.setItem('rnr-sync:rnr-gm:at', new Date().toISOString());
      localStorage.setItem('rnr-gm', JSON.stringify({
        campaigns: [{
          id: 'c1', name: 'Гробница', summary: '', partyLevel: 3, xp: 0,
          members: [], encounters: [], notes: [], archived: false,
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        activeCampaignId: 'c1'
      }));
      const fog = new Array(10 * 8).fill('0');
      fog[7 * 10 + 8] = '1'; // клетка засады скрыта
      localStorage.setItem('rnr-sync:rnr-maps:at', new Date().toISOString());
      localStorage.setItem('rnr-maps', JSON.stringify({
        maps: [{
          id: 'm1', campaignId: 'c1', name: 'Склеп', cols: 10, rows: 8, cellFeet: 5,
          levels: [{
            name: 'Этаж 1', terrain: {}, baseTerrain: 'floor',
            walls: {}, props: [], fog: fog.join('')
          }],
          level: 0, background: null,
          tokens: [
            { id: 't1', name: 'Гром', kind: 'player', size: 'medium', x: 1, y: 1, hp: 12, hpMax: 20 },
            { id: 't2', name: 'Тролль', kind: 'foe', size: 'medium', x: 4, y: 4, hp: 30, hpMax: 60 },
            { id: 't3', name: 'Засада', kind: 'foe', size: 'medium', x: 8, y: 7 }
          ],
          createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
        }],
        currentId: 'm1'
      }));
    })();
    true;
  `;
}

/** Что лежит на сервере под этим кодом — смотрим глазами постороннего. */
const tableOnServer = (win, code) => js(win, `
  (async function () {
    const url = ${JSON.stringify(SERVER)} + '/api/table?code=' + ${JSON.stringify(code)};
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return JSON.stringify({ status: res.status });
    const data = await res.json();
    return data.value;
  })()
`);

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) errors.push(e.message);
    });
    await new Promise((r) => setTimeout(r, 1500));

    /* --- 1. Привязка к серверу: без неё стол не работает --- */
    // Прежнюю привязку убираем: с чужим токеном экран показал бы связь, а
    // сервер отвечал бы отказом — и разбираться пришлось бы долго.
    await js(win, `localStorage.removeItem('rnr-server'); true;`);
    await go(win, "/settings/server");
    // Экран привязки только входит, но не регистрирует. На чистом сервере
    // такой учётной записи ещё нет, и проверка падала бы на «Неверная почта
    // или пароль», хотя стол при этом цел.
    await js(win, `
      fetch(${JSON.stringify(SERVER)} + "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: ${JSON.stringify(EMAIL)}, password: ${JSON.stringify(PASSWORD)} }),
      }).then(() => true).catch(() => true)
    `);
    await new Promise((r) => setTimeout(r, 600));
    ok("адрес введён", (await setInput(win, "server-url", SERVER)) === true);
    ok("почта введена", (await setInput(win, "server-email", EMAIL)) === true);
    ok("пароль введён", (await setInput(win, "server-password", PASSWORD)) === true);
    ok("кнопка привязки нажата", (await click(win, "server-connect")) === true);
    await new Promise((r) => setTimeout(r, 2500));
    const link = await js(win, `localStorage.getItem('rnr-server')`);
    ok("устройство привязано к серверу", !!link && link.includes("token"));

    // Карту кладём после привязки: при первом обмене приложение забирает
    // карты с сервера, и посеянное раньше он бы затёр.
    await js(win, seedMap());

    /* --- 2. Мастер открывает стол --- */
    await go(win, "/gm/maps");
    // Правая колонка карты разложена по вкладкам: стол живёт на своей.
    await js(win, `
      (function () {
        const t = [...document.querySelectorAll('[data-testid="map-panel-tabs"] [role="tab"]')]
          .find((x) => x.innerText.trim() === "Стол");
        if (t) t.click();
        return !!t;
      })()
    `);
    await new Promise((r) => setTimeout(r, 500));
    let body = await text(win);
    ok("на карте есть панель стола", body.includes("Показать игрокам"), body.slice(0, 200));

    ok("стол открыт", (await clickAria(win, "Открыть стол для игроков")) === true);
    await new Promise((r) => setTimeout(r, 2500));

    const code = await testid(win, "table-code");
    ok("код стола показан", !!code && code.length === 6, String(code));

    const status = await testid(win, "table-status");
    ok("мастеру сказано, что игроки видят карту",
      !!status && status.includes("Игроки видят карту"), String(status));

    /* --- 3. На сервере лежит выжимка, а не мастерская карта --- */
    const raw = await tableOnServer(win, code);
    ok("карта лежит на сервере", !!raw && raw.includes("Склеп"), String(raw).slice(0, 80));
    const snapshot = JSON.parse(raw);
    const names = snapshot.map.tokens.map((t) => t.name);
    ok("герой уехал игрокам", names.includes("Гром"), names.join(","));
    ok("фишка под туманом не уехала", !names.includes("Засада"), names.join(","));
    const troll = snapshot.map.tokens.find((t) => t.name === "Тролль");
    ok("хиты противника не уехали", troll && troll.hp === undefined, JSON.stringify(troll));
    const hero = snapshot.map.tokens.find((t) => t.name === "Гром");
    ok("свои хиты уехали", hero && hero.hp === 12, JSON.stringify(hero));

    /* --- 4. Игрок подключается по коду --- */
    // Персонаж игрока зовут так же, как фишку: по имени игрок и находит на
    // карте себя — второго правила для этого не заводили.
    await js(win, `
      (function () {
        localStorage.setItem('rnr-app-mode', 'player');
        localStorage.setItem('pf2e_active_character', JSON.stringify({
          id: 'hero', name: 'Гром', heritage: 'Дварф',
          characterClass: 'Воин', level: 3
        }));
      })();
      true;
    `);
    await go(win, "/table");
    body = await text(win);
    ok("экран стола открылся", body.includes("Подключиться к столу"), body.slice(0, 160));

    await setInput(win, "table-code-input", code);
    ok("подключение запущено", (await js(win, `
      (function () {
        const b = [...document.querySelectorAll("button")]
          .find((x) => x.innerText.includes("Смотреть карту"));
        if (b) b.click();
        return !!b;
      })()
    `)) === true);
    await new Promise((r) => setTimeout(r, 2500));

    body = await text(win);
    ok("игрок видит название карты", body.includes("Склеп"), body.slice(0, 200));
    ok("поле нарисовано", (await js(win, `!!document.querySelector('[data-testid="table-canvas"]')`)) === true);
    ok("фишка героя на поле",
      (await js(win, `!!document.querySelector('[data-testid="token-t1"]')`)) === true);
    ok("засады у игрока нет",
      (await js(win, `!document.querySelector('[data-testid="token-t3"]')`)) === true);
    ok("игроку сказано, что свою фишку можно двигать",
      (await js(win, `!!document.querySelector('[data-testid="table-move-hint"]')`)) === true);

    /* --- 5. Мастер двигает фишку, у игрока догоняет --- */
    await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-maps'));
        state.maps[0].tokens[0].x = 6;
        state.maps[0].tokens[0].y = 6;
        localStorage.setItem('rnr-maps', JSON.stringify(state));
      })();
      true;
    `);
    // Возвращаемся к мастеру: панель сама отправит новую версию.
    await js(win, `localStorage.setItem('rnr-app-mode', 'gm'); true;`);
    await go(win, "/gm/maps");
    await new Promise((r) => setTimeout(r, 3500));

    const moved = JSON.parse(await tableOnServer(win, code));
    const heroMoved = moved.map.tokens.find((t) => t.name === "Гром");
    ok("правки мастера уехали сами", heroMoved && heroMoved.x === 6,
      JSON.stringify(heroMoved));

    /* --- 5б. Игрок двигает свою фишку, мастер её подхватывает --- */
    // Игрок отправляет шаг тем же запросом, что и экран стола: код — пропуск,
    // вход не нужен. Проверяем не кнопку, а дорожку целиком.
    const sendMove = (token, x, y, by = "Гром") => js(win, `
      (async function () {
        const res = await fetch(${JSON.stringify(SERVER)} + '/api/table/move', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: ${JSON.stringify(code)}, token: ${JSON.stringify(token)},
            x: ${JSON.stringify(x)}, y: ${JSON.stringify(y)}, by: ${JSON.stringify(by)}
          })
        });
        return res.status;
      })()
    `);

    // Уводим мастера на боевой экран — именно там он проводит бой. Раньше
    // стол на нём замирал: карта у игроков застывала, а их шаги копились до
    // возвращения на экран карт. Теперь боевой экран ведёт стол сам.
    //
    // Бой заводится руками: без него экран показывает «Нет открытого боя» и
    // карты на нём нет вовсе. Проверка метки это и вскрыла — она искала метку
    // на карте, которой на экране не было, и падала не по делу.
    await js(win, `
      (function () {
        const order = [
          {id:'p1',baseName:'Гром',name:'Гром',kind:'player',initiative:18,
           hp:12,hpMax:20,ac:18,conditions:[],dead:false,perception:9},
          {id:'f1',baseName:'Тролль',name:'Тролль',kind:'creature',initiative:12,
           hp:60,hpMax:115,ac:20,level:5,conditions:[],dead:false,perception:11}
        ];
        localStorage.setItem('rnr-battles', JSON.stringify({
          battles: [{
            id: 'b1', campaignId: null, title: 'Стол',
            createdAt: '2026-01-01T00:00:00.000Z', finishedAt: null,
            state: { id: 'b1', title: 'Стол', round: 1, turnIndex: 0, order,
                     createdAt: '2026-01-01T00:00:00.000Z' }
          }],
          currentId: 'b1'
        }));
      })();
      true;
    `);
    await go(win, "/encounter/run");
    ok("бой открыт и карта на боевом экране есть",
      (await js(win,
        `!!document.querySelector('[data-testid="table-canvas"]')`)) === true);
    ok("шаг игрока принят", (await sendMove("t1", 2, 5)) === 200);
    // Чужая фишка: сервер её примет, а мастер обязан отказать — двигаются
    // только фишки игроков, что бы ни пришло по сети.
    ok("шаг за тролля тоже принят сервером", (await sendMove("t2", 0, 0)) === 200);

    // Никуда не уходим: шаг должен примениться прямо на боевом экране.
    await new Promise((r) => setTimeout(r, 5000));

    const afterMove = await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-maps'));
        const t = state.maps[0].tokens;
        return JSON.stringify({
          hero: t.find((x) => x.id === 't1'),
          troll: t.find((x) => x.id === 't2')
        });
      })()
    `);
    const seen = JSON.parse(afterMove);
    ok("шаг применился, пока мастер на боевом экране",
      seen.hero.x === 2 && seen.hero.y === 5, JSON.stringify(seen.hero));
    ok("фишку противника игрок не двигает",
      seen.troll.x === 4 && seen.troll.y === 4, JSON.stringify(seen.troll));

    // И обратная сторона: правка карты, сделанная во время боя, уезжает
    // игрокам с этого же экрана — без возвращения в раздел «Карты».
    await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-maps'));
        state.maps[0].tokens[1].x = 7;
        state.maps[0].tokens[1].y = 2;
        localStorage.setItem('rnr-maps', JSON.stringify(state));
        // Запись руками мимо хранилища карт: подписчикам в этой же вкладке
        // браузер события не шлёт, поэтому будим их сами — так же, как это
        // делает вторая вкладка программы.
        window.dispatchEvent(new StorageEvent('storage', { key: 'rnr-maps' }));
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 5000));
    const fromBattle = JSON.parse(await tableOnServer(win, code));
    const trollOnTable = fromBattle.map.tokens.find((t) => t.name === "Тролль");
    ok("карта уехала игрокам прямо с боевого экрана",
      trollOnTable && trollOnTable.x === 7, JSON.stringify(trollOnTable));

    // Мастер двигает ту же фишку сам — старый шаг игрока не тянет её назад.
    await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-maps'));
        state.maps[0].tokens[0].x = 9;
        state.maps[0].tokens[0].y = 1;
        localStorage.setItem('rnr-maps', JSON.stringify(state));
      })();
      true;
    `);
    await new Promise((r) => setTimeout(r, 4000));
    const held = await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-maps'));
        return JSON.stringify(state.maps[0].tokens.find((t) => t.id === 't1'));
      })()
    `);
    ok("применённый шаг не возвращает фишку назад",
      JSON.parse(held).x === 9, held);

    // Метка «сюда»: игрок показывает мастеру клетку. Фишку она не двигает.
    const heroBefore = JSON.parse(await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-maps'));
        return JSON.stringify(state.maps[0].tokens.find((t) => t.id === 't1'));
      })()
    `));
    ok("метка принята сервером", (await js(win, `
      (async function () {
        const res = await fetch(${JSON.stringify(SERVER)} + '/api/table/move', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: ${JSON.stringify(code)}, token: 'ping', x: 3, y: 6,
            by: 'Гром', kind: 'ping'
          })
        });
        return res.status;
      })()
    `)) === 200);
    await new Promise((r) => setTimeout(r, 4000));
    const pingDrawn = await js(win,
      `document.querySelectorAll('[data-testid="table-ping"]').length`);
    ok("метка видна мастеру на карте", pingDrawn > 0, String(pingDrawn));
    const heroAfter = JSON.parse(await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-maps'));
        return JSON.stringify(state.maps[0].tokens.find((t) => t.id === 't1'));
      })()
    `));
    ok("метка ничего не двигает",
      heroAfter.x === heroBefore.x && heroAfter.y === heroBefore.y,
      `${heroBefore.x},${heroBefore.y} → ${heroAfter.x},${heroAfter.y}`);

    // Чужим именем чужую фишку не подвинуть: код стола знают все за столом,
    // и путаница «двое игроков двигают друг друга» должна быть невозможна.
    ok("шаг с чужим именем принят сервером",
      (await sendMove("t1", 0, 7, "Совсем другой")) === 200);
    await new Promise((r) => setTimeout(r, 4000));
    const foreign = await js(win, `
      (function () {
        const state = JSON.parse(localStorage.getItem('rnr-maps'));
        return JSON.stringify(state.maps[0].tokens.find((t) => t.id === 't1'));
      })()
    `);
    ok("мастер не двигает фишку по чужому имени",
      JSON.parse(foreign).x === 9, foreign);

    /* --- 6. Стол закрывается --- */
    // Кнопки живут на экране карт — туда и возвращаемся.
    await go(win, "/gm/maps");
    ok("стол закрыт", (await clickAria(win, "Закрыть стол")) === true);
    await new Promise((r) => setTimeout(r, 1800));
    const gone = await tableOnServer(win, code);
    ok("карты на сервере больше нет", String(gone).includes('"status":404'), String(gone).slice(0, 60));

    await js(win, `
      (function () {
        localStorage.removeItem('rnr-server');
        localStorage.removeItem('rnr-table-host');
        localStorage.removeItem('rnr-table-guest');
        localStorage.removeItem('rnr-maps');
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
