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
