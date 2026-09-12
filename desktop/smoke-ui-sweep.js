// Сплошной обход интерфейса: каждый экран в обоих режимах на телефонной и
// настольной ширине.
//
// Прежние проверки смотрели на экраны поодиночке и по делу: считает ли лист
// правильно, доезжает ли покупка до боя. Вопрос «а всё ли вообще видно и
// нажимается» не задавал никто, и ответить на него выборочно нельзя — надо
// пройти всё.
//
// Что проверяется на каждом экране:
//   • экран отрисовался, а не упал в заглушку ошибки;
//   • у каждой кнопки есть название — текстом, aria-label или title;
//   • ни одна видимая кнопка не нулевого размера;
//   • ни одна видимая кнопка не перекрыта чужим слоем (это ловит кнопки,
//     уехавшие под нижнюю панель вкладок);
//   • на телефоне цель нажатия не меньше 24 пикселей;
//   • в консоли пусто.
require("./main.js");

const { app, BrowserWindow } = require("electron");

let failures = 0;
const problems = [];

function ok(label, condition, extra = "") {
  if (!condition) failures++;
  console.log(`${condition ? "OK  " : "FAIL"} ${label}${extra ? " — " + extra : ""}`);
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const js = (win, code) => win.webContents.executeJavaScript(code);

async function waitForWindow() {
  for (let i = 0; i < 100; i++) {
    const w = BrowserWindow.getAllWindows();
    if (w.length) return w[0];
    await pause(100);
  }
  throw new Error("окно не появилось");
}

/* Экраны игрока и экраны мастера. Списки взяты из lib/nav-model.ts плюс то,
   что открывается не из навигации: правка листа, личный кабинет, вход. */
const PLAYER_ROUTES = [
  "/", "/character", "/character/edit", "/characters", "/combat", "/inventory",
  "/magic", "/notes", "/history", "/development", "/shop", "/shop/longsword",
  "/world", "/world/races/dwarves", "/rituals", "/search", "/table", "/more",
  "/login", "/register", "/forgot-password", "/settings/server",
  "/settings/change-password", "/licenses",
];
const GM_ROUTES = [
  "/gm", "/gm/campaigns", "/gm/encounters", "/gm/maps", "/gm/notes",
  "/gm/reference", "/gm/rolls", "/encounter", "/encounter/run",
  "/world", "/rituals", "/search", "/more",
];

const SIZES = [
  { name: "телефон", w: 390, h: 844, touch: true },
  { name: "ноутбук", w: 1280, h: 800, touch: false },
];

/** Персонаж, сумка, заметки и кампания — чтобы экраны не были пустыми. */
function seed(mode) {
  return `
    (function () {
      localStorage.setItem('rnr-app-mode', ${JSON.stringify(mode)});
      localStorage.setItem('pfc-db:inventory', JSON.stringify({
        p1: { id:'p1', name:'Целебное зелье (малое)', quantity:4, weight:0.1,
          price:4, description:'', category:'potion', icon:'FlaskConical',
          equipSlot:null, updatedAt:'2026-01-01T00:00:00.000Z' },
        a1: { id:'a1', name:'Алхимический огонь (слабый)', quantity:2, weight:0.1,
          price:3, description:'', category:'alchemical', icon:'FlaskConical',
          equipSlot:null, updatedAt:'2026-01-01T00:00:00.000Z' },
        w1: { id:'w1', name:'Длинный меч', quantity:1, weight:1, price:1,
          description:'', category:'weapon', icon:'Sword', equipSlot:'melee',
          updatedAt:'2026-01-01T00:00:00.000Z' },
        r1: { id:'r1', name:'Верёвка', quantity:1, weight:1, price:5,
          description:'', category:'gear', icon:'Package', equipSlot:null,
          updatedAt:'2026-01-01T00:00:00.000Z' }
      }));
      localStorage.setItem('pfc-db:notes', JSON.stringify({
        n1: { id:'n1', title:'Староста Броль', content:'Обещал награду за волков — десять золотых за голову вожака.',
          tags:['NPC'], pinned:true, updatedAt:'2026-01-01T00:00:00.000Z' },
        n2: { id:'n2', title:'Мельница', content:'За мельницей след, ведёт к оврагу.',
          tags:['локации'], pinned:false, updatedAt:'2026-01-01T00:00:00.000Z' }
      }));
      localStorage.setItem('pfc-db:character_history', JSON.stringify({
        hero: { id:'hero', biography:'Родился в горах.', past:'Ходил с караванами.',
          plans:'Найти брата.', quests:'Волки у мельницы.',
          updatedAt:'2026-01-01T00:00:00.000Z' }
      }));
      const skills = [
        { name:'Атлетика', total:9, proficiencyLevel:'expert', ability:4, item:0, temp:0 },
        { name:'Выживание', total:6, proficiencyLevel:'trained', ability:1, item:0, temp:0 }
      ];
      localStorage.setItem('pfc-db:characters', JSON.stringify({ hero: {
        id:'hero', name:'Гром', playerName:'Аня', heritage:'Дварф', background:'Стражник',
        characterClass:'Воин', size:'Средний', alignment:'', traits:'', deity:'',
        level:5, heroPoints:1, strength:18, dexterity:12, constitution:14,
        intelligence:10, wisdom:12, charisma:10, classDc:21, initiative:6,
        ac:21, acBase:10, acArmor:4, acShield:0, acBonus:0, armorCheckPenalty:0,
        armorType:'', shield:'', fortitude:12, fortitudeBase:0, fortitudeAbility:2,
        fortitudeItem:0, fortitudeTemp:0, reflex:9, reflexBase:0, reflexAbility:1,
        reflexItem:0, reflexTemp:0, will:10, willBase:0, willAbility:1, willItem:0,
        willTemp:0, hp:78, hpMax:78, hpCurrent:61, hpTemp:0, dying:0, wounded:0,
        speed:25, perception:9, senses:'', resistances:'', immunities:'',
        conditions:'', speedTypes:'', skills, feats:['diehard','weapon-proficiency'],
        meleeAttacks:[{ name:'Длинный меч', bonus:13, damage:'1к8+4', traits:'универсальное' }],
        rangedAttacks:[], weaponProficiencies:[], armorProficiencies:[],
        spells:[], focuses:[], spellDc:0, spellSlots:{}, languages:'Общий, Дварфийский',
        updatedAt:'2026-01-01T00:00:00.000Z' } }));
      localStorage.setItem('pf2e_active_character', JSON.stringify({
        id:'hero', name:'Гром', heritage:'Дварф', characterClass:'Воин',
        level:5, skills }));
      localStorage.setItem('rnr-gm', JSON.stringify({
        activeCampaignId: 'c1',
        campaigns: [{
          id:'c1', name:'Гробница Забытого Короля', summary:'Три сессии позади.',
          progression:'xp', partyLevel:5, xp:420,
          members:[{ id:'m1', playerName:'Аня', characterName:'Гром', ancestry:'Дварф',
            characterClass:'Воин', level:5, perception:9, stealth:4, notes:'' }],
          encounters:[], notes:[{ id:'gn1', title:'Староста Броль',
            body:'Обещал награду.', kind:'npc', pinned:false, date:'',
            createdAt:'2026-01-01T00:00:00.000Z', updatedAt:'2026-01-01T00:00:00.000Z' }],
          archived:false, createdAt:'2026-01-01T00:00:00.000Z',
          updatedAt:'2026-01-01T00:00:00.000Z'
        }]
      }));
    })(); true;
  `;
}

/* Разбор одного экрана.
 *
 * Каждая кнопка проверяется там, где её увидит человек: сначала её подводят к
 * середине окна, и только потом смотрят размер и то, что лежит поверх. Без
 * этого проверка врёт в обе стороны — кнопка в длинном списке стоит под нижней
 * панелью просто потому, что список ещё не прокрутили, а прилипшая шапка
 * закрывает всё подряд, стоит домотать до конца.
 */
const AUDIT = `
  (function (touch) {
    const label = (el) => {
      const t = (el.innerText || "").trim();
      if (t) return t.slice(0, 40).replace(/\\n/g, " ");
      const a = el.getAttribute("aria-label") || el.getAttribute("title") || "";
      return a.trim().slice(0, 40);
    };
    const where = (el) => {
      const cls = el.className;
      const s = (cls && cls.baseVal !== undefined ? cls.baseVal : cls || "").toString();
      return el.tagName.toLowerCase() + (s ? "." + s.trim().split(/\\s+/).slice(0, 2).join(".") : "");
    };

    /*
     * Содержимое закрытого <details> в нынешнем Chromium остаётся в разметке:
     * у кнопок внутри есть и размер, и координаты, но не отрисованы они ни
     * пикселем. innerText у них пустой, а elementFromPoint возвращает то, что
     * за ними, — без этого отбора на каждом свёрнутом списке находилась
     * «кнопка без названия, которую не нажать».
     */
    const inClosedDetails = (el) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (p.tagName === "DETAILS" && !p.open) {
          const sum = p.querySelector(":scope > summary");
          if (!sum || !sum.contains(el)) return true;
        }
      }
      return false;
    };

    const out = { unnamed: [], zero: [], covered: [], small: [], total: 0 };
    const nodes = [...document.querySelectorAll('button, a[href], [role="button"], summary')];
    for (const el of nodes) {
      if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") continue;
      const st = getComputedStyle(el);
      if (st.visibility === "hidden" || st.display === "none" || st.opacity === "0") continue;
      if (inClosedDetails(el)) continue;
      out.total++;

      const name = label(el);
      if (!name) out.unnamed.push(where(el));

      // Подводим к середине окна: там не мешают ни шапка, ни нижние вкладки.
      try { el.scrollIntoView({ block: "center", inline: "nearest" }); } catch (e) { /* нечего прокручивать */ }

      const r = el.getBoundingClientRect();
      const tag = where(el) + " «" + name + "»";
      if (r.width < 1 || r.height < 1) { out.zero.push(tag); continue; }
      /*
       * Ссылка посреди предложения размеру не подчиняется: её высоту задаёт
       * строка текста вокруг, и растягивать её — значит рвать абзац. WCAG 2.2
       * (2.5.8) на этот случай делает исключение «inline», и мы тоже.
       */
      const inSentence =
        getComputedStyle(el).display === "inline" &&
        el.parentElement &&
        (el.parentElement.textContent || "").trim().length > (el.textContent || "").trim().length;
      if (touch && !inSentence && (r.width < 24 || r.height < 24)) {
        out.small.push(tag + " " + Math.round(r.width) + "×" + Math.round(r.height));
      }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
      if (cx < 0 || cy < 0 || cx > vw || cy > vh) continue;
      const hit = document.elementFromPoint(cx, cy);
      if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
        out.covered.push(tag + " закрыт " + where(hit));
      }
    }
    const body = (document.body.innerText || "").trim();
    out.len = body.length;
    out.crashed = /Application error|Unhandled Runtime Error|Что-то пошло не так/i.test(body);
    return out;
  })
`;


/*
 * Отклик на наведение проверяется поведением, а не классами.
 *
 * Считать `hover:` в списке классов бесполезно: на витрине магазина отклик даёт
 * обёртка `group`, а сама ссылка ни одного такого класса не несёт, и проверка
 * по классам объявила бы бедой четыреста кнопок из восьмисот. Поэтому мышь
 * действительно подводится к кнопке, и вычисленный стиль сравнивается до и
 * после — вместе со стилем вложенных значков и подписей.
 */
const STYLE_SNAPSHOT = `
  (function (i) {
    const nodes = [...document.querySelectorAll('button, a[href], [role="button"], summary')]
      .filter((e) => e.offsetParent !== null);
    const el = nodes[i];
    if (!el) return null;
    const parts = [el, ...el.querySelectorAll('*')].slice(0, 12);
    return parts.map((p) => {
      const s = getComputedStyle(p);
      return [s.backgroundColor, s.color, s.borderColor, s.opacity, s.transform,
              s.boxShadow, s.textDecorationLine, s.filter].join('|');
    }).join('##');
  })
`;

const HOVER_TARGET = `
  (function (i) {
    const nodes = [...document.querySelectorAll('button, a[href], [role="button"], summary')]
      .filter((e) => e.offsetParent !== null);
    const el = nodes[i];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    if (cx < 1 || cy < 1 || cx > innerWidth - 1 || cy > innerHeight - 1) return null;
    // Точка покоя должна лежать ВНЕ кнопки. Угол (2,2) не годится: он попадает
    // внутрь шапки-логотипа бокового меню, и «спокойный» снимок снимался уже
    // наведённым — кнопка выглядела безответной, хотя отзывалась.
    const inside = (x, y) => x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 1 && y <= r.bottom + 1;
    const corners = [[2, 2], [innerWidth - 2, innerHeight - 2], [innerWidth - 2, 2],
                     [2, innerHeight - 2], [Math.round(innerWidth / 2), innerHeight - 2]];
    const rest = corners.find(([x, y]) => !inside(x, y));
    if (!rest) return null;
    // Отклик на наведение можно мерить только у того, что и правда лежит под
    // курсором. Кнопка шапки под модальным окном не подсвечивается — и не
    // должна; про закрытый доступ есть отдельная проверка «не нажать».
    const atPoint = document.elementFromPoint(cx, cy);
    const underCursor = !!atPoint && (el === atPoint || el.contains(atPoint));
    const cls = (el.className && el.className.baseVal !== undefined
      ? el.className.baseVal : el.className || '').toString();
    return { x: cx, y: cy, restX: rest[0], restY: rest[1], underCursor,
      key: el.tagName.toLowerCase() + ' «' +
        (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 28)
          .split(String.fromCharCode(10)).join(' ') + '»',
      disabled: !!el.disabled || cls.indexOf('pointer-events-none') >= 0 };
  })
`;

/**
 * Один замер отклика: развели мышь, сняли слепок, навели, сняли снова.
 * Вернёт true, если ничего не изменилось.
 */
async function looksMute(win, js, pause, i, target, settle) {
  win.webContents.sendInputEvent({ type: "mouseMove", x: target.restX, y: target.restY });
  await pause(settle);
  const before = await js(win, `(${STYLE_SNAPSHOT})(${i})`);
  win.webContents.sendInputEvent({ type: "mouseMove", x: target.x, y: target.y });
  await pause(settle * 4);
  const after = await js(win, `(${STYLE_SNAPSHOT})(${i})`);
  win.webContents.sendInputEvent({ type: "mouseMove", x: target.restX, y: target.restY });
  return !!before && !!after && before === after;
}

/**
 * Кнопки, не отзывающиеся на наведение ничем.
 *
 * Замер повторяется: показавшуюся безответной кнопку мерим второй раз и с
 * запасом по времени. 12 сентября обход один раз сказал, что логотип на экране
 * «Мир» не отзывается, а на повторе всё было зелено: на тяжёлой странице — там
 * разом грузится дюжина видов мест и полсотни портретов — отрисовщик не
 * успевает пересчитать стиль за отведённые полтораста миллисекунд. Проверка,
 * которая иногда врёт, хуже отсутствующей: её перестают читать.
 */
async function muteButtons(win, js, pause) {
  const count = await js(
    win,
    `[...document.querySelectorAll('button, a[href], [role="button"], summary')].filter((e) => e.offsetParent !== null).length`,
  );
  const mute = [];
  for (let i = 0; i < Math.min(count, 40); i++) {
    const target = await js(win, `(${HOVER_TARGET})(${i})`);
    if (!target || target.disabled || !target.underCursor) continue;
    if (!(await looksMute(win, js, pause, i, target, 40))) continue;
    // Второе мнение, не торопясь.
    if (await looksMute(win, js, pause, i, target, 160)) mute.push(target.key);
  }
  return mute;
}

/** Одинаковые беды на одном экране показываем по разу. */
function uniq(list) {
  return [...new Set(list)];
}

app.whenReady().then(async () => {
  try {
    const win = await waitForWindow();
    const consoleErrors = [];
    win.webContents.on("console-message", (e) => {
      if (e.level === "error" || e.level === 3) consoleErrors.push(e.message);
    });
    await pause(1500);

    for (const mode of ["player", "gm"]) {
      await js(win, seed(mode));
      const routes = mode === "player" ? PLAYER_ROUTES : GM_ROUTES;
      for (const size of SIZES) {
        win.setContentSize(size.w, size.h);
        await pause(400);
        for (const route of routes) {
          try {
            await win.loadURL("app://roll-and-rune" + route);
          } catch {
            /* редирект — не ошибка */
          }
          await pause(1500);
          const res = await js(win, `(${AUDIT})(${size.touch})`);
          const tag = `${mode === "player" ? "игрок" : "мастер"} ${size.name} ${route}`;
          if (res.crashed) problems.push(`${tag}: экран упал в заглушку ошибки`);
          if (res.len < 40) problems.push(`${tag}: пусто (${res.len} символов)`);
          if (res.total === 0) problems.push(`${tag}: ни одной кнопки`);
          const take = (list, what) =>
            uniq(list).slice(0, 4).forEach((x) => problems.push(`${tag}: ${what} — ${x}`));
          if (!size.touch) {
            const mute = await muteButtons(win, js, pause);
            take(mute, "не отзывается на наведение");
          }
          take(res.unnamed, "кнопка без названия");
          take(res.zero, "нулевой размер");
          take(res.covered, "не нажать");
          take(res.small, "мелкая цель");
        }
      }
    }

    ok("обойдено экранов",
      true,
      `${PLAYER_ROUTES.length} игроцких и ${GM_ROUTES.length} мастерских на двух ширинах`);
    ok("бед на экранах нет", problems.length === 0, `найдено ${problems.length}`);
    problems.slice(0, 60).forEach((p) => console.log("   · " + p));
    if (problems.length > 60) console.log(`   · …и ещё ${problems.length - 60}`);

    await js(win, `
      ['pfc-db:characters','pf2e_active_character','pfc-db:inventory',
       'pfc-db:notes','pfc-db:character_history','rnr-gm']
        .forEach((k) => localStorage.removeItem(k));
      true;
    `);

    console.log("\nОшибки консоли:", consoleErrors.length);
    consoleErrors.slice(0, 10).forEach((e) => console.log("  " + String(e).slice(0, 200)));
    if (consoleErrors.length) failures++;

    console.log(failures === 0 ? "\nИТОГ: всё зелёное" : `\nИТОГ: провалов ${failures}`);
    app.exit(failures === 0 ? 0 : 1);
  } catch (e) {
    console.error("СБОЙ:", e);
    app.exit(1);
  }
});
