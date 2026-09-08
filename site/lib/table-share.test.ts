/**
 * Стол: код приглашения и выжимка карты для игроков.
 */

import { describe, expect, it } from "vitest";
import {
  CODE_LENGTH,
  isTableCode,
  newTableCode,
  normalizeTableCode,
  parseSnapshot,
  playerBattle,
  playerNames,
  playerSnapshot,
} from "@/lib/table-share";
import {
  addToken,
  createMap,
  emptyMapsState,
  fillFog,
  getCurrentMap,
  setBackground,
  addLevel,
  updateToken,
  type BattleMap,
} from "@/lib/map-store";

function board(): { map: BattleMap; state: ReturnType<typeof emptyMapsState> } {
  const state = createMap(emptyMapsState(), {
    name: "Склеп",
    cols: 10,
    rows: 8,
    campaignId: null,
  });
  return { state, map: getCurrentMap(state)! };
}

describe("код стола", () => {
  it("нужной длины и только из своего алфавита", () => {
    for (let i = 0; i < 50; i += 1) {
      const code = newTableCode();
      expect(code).toHaveLength(CODE_LENGTH);
      expect(isTableCode(code)).toBe(true);
    }
  });

  it("в алфавите нет знаков, которые путают на слух и на вид", () => {
    // Ноль и «O», единица и «I»: код диктуют вслух, и «ноль» не должен
    // превращаться в «о».
    const seen = new Set<string>();
    for (let i = 0; i < 400; i += 1) for (const c of newTableCode()) seen.add(c);
    for (const bad of ["0", "O", "1", "I", "L"]) {
      expect(seen.has(bad), bad).toBe(false);
    }
  });

  it("код читается как угодно: пробелы, регистр, дефисы", () => {
    expect(normalizeTableCode(" k7q-x2m ")).toBe("K7QX2M");
    expect(isTableCode("k7q x2m")).toBe(true);
  });

  it("недоделанный или чужой код не проходит", () => {
    expect(isTableCode("K7Q")).toBe(false);
    expect(isTableCode("")).toBe(false);
    // «O» и «0» в алфавит не входят, значит такой код никто не выдавал.
    expect(isTableCode("K7QX2O")).toBe(false);
  });
});

describe("что видят игроки", () => {
  const at = "2026-08-10T12:00:00.000Z";

  it("фишку под туманом вырезает целиком", () => {
    const { state, map } = board();
    let next = addToken(state, map.id, { name: "Засада", kind: "foe", x: 2, y: 2 });
    next = fillFog(next, map.id, true);
    const snapshot = playerSnapshot(getCurrentMap(next)!, at);
    expect(snapshot.map.tokens).toHaveLength(0);
  });

  it("открытые фишки остаются", () => {
    const { state, map } = board();
    const next = addToken(state, map.id, { name: "Гром", kind: "player", x: 1, y: 1 });
    const snapshot = playerSnapshot(getCurrentMap(next)!, at);
    expect(snapshot.map.tokens.map((t) => t.name)).toEqual(["Гром"]);
  });

  it("хиты противника наружу не уходят, а свои — да", () => {
    const { state, map } = board();
    let next = addToken(state, map.id, { name: "Гром", kind: "player", x: 1, y: 1 });
    next = addToken(next, map.id, { name: "Тролль", kind: "foe", x: 4, y: 4 });
    const tokens = getCurrentMap(next)!.tokens;
    next = updateToken(next, map.id, tokens[0].id, { hp: 12, hpMax: 20 });
    next = updateToken(next, map.id, tokens[1].id, { hp: 30, hpMax: 60 });

    const snapshot = playerSnapshot(getCurrentMap(next)!, at);
    const hero = snapshot.map.tokens.find((t) => t.name === "Гром")!;
    const troll = snapshot.map.tokens.find((t) => t.name === "Тролль")!;
    expect(hero.hp).toBe(12);
    expect(troll.hp).toBeUndefined();
    expect(troll.hpMax).toBeUndefined();
  });

  it("фишка скрытого противника зовётся так же, как он в очереди", () => {
    // Иначе имя, скрытое в очереди, уезжало бы на карту первой буквой:
    // «Т» вместо «П» выдаёт тролля не хуже подписи.
    const { state, map } = board();
    const next = addToken(state, map.id, {
      name: "Тролль",
      kind: "foe",
      x: 2,
      y: 2,
      combatantId: "f1",
    });
    const battle = playerBattle("Засада", 1, 0, [
      {
        id: "f1", name: "Тролль", kind: "creature", initiative: 12,
        hp: 40, hpMax: 40, dead: false,
      },
    ]);
    const snapshot = playerSnapshot(getCurrentMap(next)!, at, undefined, battle);
    expect(snapshot.map.tokens[0].name).toBe("Противник 1");
  });

  it("тяжёлые картинки не уезжают: они не поместились бы в документ", () => {
    const { state, map } = board();
    let next = addToken(state, map.id, { name: "Гром", kind: "player", x: 1, y: 1 });
    const tokenId = getCurrentMap(next)!.tokens[0].id;
    next = updateToken(next, map.id, tokenId, {
      avatar: "data:image/png;base64,AAAA",
    });
    next = setBackground(next, map.id, {
      url: "data:image/png;base64,BBBB",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      opacity: 1,
    });

    const snapshot = playerSnapshot(getCurrentMap(next)!, at);
    expect(snapshot.map.background).toBeNull();
    expect(snapshot.map.tokens[0].avatar).toBeNull();
    // Сама выжимка должна оставаться маленькой.
    expect(JSON.stringify(snapshot).length).toBeLessThan(20_000);
  });

  it("уезжает только показанный этаж", () => {
    const { state, map } = board();
    const next = addLevel(state, map.id, "Второй этаж");
    const snapshot = playerSnapshot(getCurrentMap(next)!, at);
    expect(snapshot.map.levels).toHaveLength(1);
    expect(snapshot.map.level).toBe(0);
  });

  it("фишки показанного этажа встают на первый: этаж у выжимки один", () => {
    const { state, map } = board();
    let next = addToken(state, map.id, { name: "Гром", kind: "player", x: 1, y: 1 });
    next = addLevel(next, map.id, "Второй этаж");
    next = addToken(next, map.id, { name: "Лучник", kind: "ally", x: 2, y: 2 });
    const snapshot = playerSnapshot(getCurrentMap(next)!, at);
    expect(snapshot.map.tokens.map((t) => t.name)).toEqual(["Лучник"]);
    expect(snapshot.map.tokens[0].level).toBe(0);
  });
});

describe("разбор пришедшей выжимки", () => {
  it("своя выжимка читается обратно", () => {
    const { map } = board();
    const snapshot = playerSnapshot(map, "2026-08-10T12:00:00.000Z", "Осада");
    const back = parseSnapshot(JSON.stringify(snapshot))!;
    expect(back.map.name).toBe("Склеп");
    expect(back.title).toBe("Осада");
  });

  it("мусор с сервера не роняет экран", () => {
    expect(parseSnapshot("не json")).toBeNull();
    expect(parseSnapshot("{}")).toBeNull();
    expect(parseSnapshot(JSON.stringify({ map: { cols: 5 } }))).toBeNull();
  });
});

describe("портреты на столе игроков", () => {
  it("ключ портрета уезжает игрокам, а тяжёлая картинка — нет", () => {
    const { state, map } = board();
    let next = addToken(state, map.id, { name: "Гоблин", kind: "foe", x: 1, y: 1 });
    const id = getCurrentMap(next)!.tokens[0].id;
    next = updateToken(next, map.id, id, {
      art: "goblin-warrior",
      avatar: "data:image/png;base64,AAAA",
    });

    const snapshot = playerSnapshot(getCurrentMap(next)!, "2026-08-29T12:00:00.000Z");
    expect(snapshot.map.tokens[0].art).toBe("goblin-warrior");
    expect(snapshot.map.tokens[0].avatar).toBeNull();
  });
});

describe("ход боя на столе", () => {
  const order = [
    {
      id: "p1", name: "Мираэль", kind: "player", initiative: 21,
      hp: 20, hpMax: 58, dead: false,
      conditions: [{ name: "Напуган", value: 2, rounds: 2 }],
    },
    {
      id: "f1", name: "Орк", kind: "creature", initiative: 14,
      hp: 10, hpMax: 40, dead: false, conditions: [],
    },
    {
      id: "h1", name: "Яма", kind: "hazard", initiative: null,
      hp: 0, hpMax: 0, dead: false, conditions: [],
    },
  ];

  it("у своих хиты точные", () => {
    const battle = playerBattle("Засада", 2, 0, order);
    expect(battle.order[0].hp).toBe(20);
    expect(battle.order[0].hpMax).toBe(58);
    expect(battle.order[0].band).toBeUndefined();
  });

  it("у противника вместо чисел ступень", () => {
    const battle = playerBattle("Засада", 2, 0, order);
    expect(battle.order[1].hp).toBeUndefined();
    expect(battle.order[1].hpMax).toBeUndefined();
    expect(battle.order[1].band).toBe("bloodied");
  });

  it("имена противников скрыты, пока мастер их не открыл", () => {
    const battle = playerBattle("Засада", 2, 0, order);
    expect(battle.order.map((c) => c.name)).toEqual([
      "Мираэль",
      "Противник 1",
      "Опасность 1",
    ]);
  });

  it("открытое имя показывается как есть", () => {
    const shown = order.map((c) =>
      c.id === "f1" ? { ...c, revealed: true } : c
    );
    expect(playerBattle("Засада", 2, 0, shown).order[1].name).toBe("Орк");
  });

  it("нумерация скрытых своя и не выдаёт состав", () => {
    // Два орка и гоблин: игрок не должен по номерам понять, что орков двое.
    const names = playerNames([
      { id: "f1", name: "Орк 1", kind: "creature", initiative: 14, hp: 1, hpMax: 1, dead: false },
      { id: "f2", name: "Гоблин", kind: "creature", initiative: 12, hp: 1, hpMax: 1, dead: false },
      { id: "f3", name: "Орк 2", kind: "creature", initiative: 10, hp: 1, hpMax: 1, dead: false },
    ]);
    expect([names.f1, names.f2, names.f3]).toEqual([
      "Противник 1",
      "Противник 2",
      "Противник 3",
    ]);
  });

  it("стороны расставлены по виду участника", () => {
    const battle = playerBattle("Засада", 2, 0, order);
    expect(battle.order.map((c) => c.side)).toEqual(["player", "foe", "hazard"]);
  });

  it("состояния и раунд переносятся", () => {
    const battle = playerBattle("Засада", 3, 1, order);
    expect(battle.round).toBe(3);
    expect(battle.turnIndex).toBe(1);
    expect(battle.order[0].conditions).toEqual([
      { name: "Напуган", value: 2, rounds: 2 },
    ]);
  });

  it("бой попадает в выжимку и разбирается обратно", () => {
    const map = {
      id: "m", name: "Карта", cols: 4, rows: 4, cellFeet: 5,
      levels: [{ terrain: {}, walls: {}, fog: false, hidden: {} }],
      level: 0, tokens: [], background: null,
      createdAt: "", updatedAt: "",
    } as unknown as Parameters<typeof playerSnapshot>[0];
    const snap = playerSnapshot(map, "2026-01-01T00:00:00.000Z", "Стол",
      playerBattle("Засада", 2, 1, order));
    const back = parseSnapshot(JSON.stringify(snap));
    expect(back?.battle?.round).toBe(2);
    expect(back?.battle?.order[1].band).toBe("bloodied");
    expect(back?.battle?.order[1].hp).toBeUndefined();
  });

  it("боя нет — поля нет", () => {
    const back = parseSnapshot(
      JSON.stringify({ map: { cols: 4, rows: 4, levels: [{}], tokens: [] }, at: "x" }),
    );
    expect(back?.battle).toBeUndefined();
  });

  it("битый бой не роняет разбор", () => {
    const back = parseSnapshot(
      JSON.stringify({
        map: { cols: 4, rows: 4, levels: [{}], tokens: [] },
        at: "x",
        battle: { round: "два", order: [{ id: 5 }, { id: "ok", name: "Гоблин" }] },
      }),
    );
    expect(back?.battle?.round).toBe(1);
    expect(back?.battle?.order).toHaveLength(1);
    expect(back?.battle?.order[0].name).toBe("Гоблин");
  });
});
