import { describe, it, expect } from "vitest";
import {
  classProfile,
  fullCasterSlots,
  spellProficiency,
  buildEntryForCharacter,
  initMagicState,
  reconcileToLevel,
} from "./magic-store";

describe("Профиль класса", () => {
  it("узнаёт заклинателей, независимо от регистра", () => {
    expect(classProfile("Волшебник")?.castingType).toBe("prepared");
    expect(classProfile("чародей")?.castingType).toBe("spontaneous");
    expect(classProfile("Бард")?.tradition).toBe("occult");
    expect(classProfile("Друид")?.ability).toBe("wisdom");
  });
  it("возвращает null для класса без заклинаний", () => {
    expect(classProfile("Воин")).toBe(null);
    expect(classProfile("")).toBe(null);
  });
});

describe("Ячейки полного заклинателя по уровню", () => {
  it("1 уровень — два слота 1 круга", () => {
    expect(fullCasterSlots(1)).toEqual({ 1: 2 });
  });
  it("2 уровень — три слота 1 круга", () => {
    expect(fullCasterSlots(2)).toEqual({ 1: 3 });
  });
  it("новый круг открывается на нечётном уровне с 2 слотами", () => {
    expect(fullCasterSlots(3)).toEqual({ 1: 3, 2: 2 });
    expect(fullCasterSlots(5)).toEqual({ 1: 3, 2: 3, 3: 2 });
  });
  it("к чётному уровню высший круг добирает третий слот", () => {
    expect(fullCasterSlots(4)).toEqual({ 1: 3, 2: 3 });
    expect(fullCasterSlots(6)).toEqual({ 1: 3, 2: 3, 3: 3 });
  });
  it("высокие уровни: 9 круг и одиночный 10-й", () => {
    expect(fullCasterSlots(17)).toMatchObject({ 9: 2 });
    const l19 = fullCasterSlots(19);
    expect(l19[9]).toBe(3);
    expect(l19[10]).toBe(1);
    expect(fullCasterSlots(20)[10]).toBe(1);
  });
});

describe("Ранг владения по уровню", () => {
  it("прогрессия волшебника: trained → expert → master → legendary", () => {
    expect(spellProficiency(1, "Волшебник")).toBe("trained");
    expect(spellProficiency(6, "Волшебник")).toBe("trained");
    expect(spellProficiency(7, "Волшебник")).toBe("expert");
    expect(spellProficiency(15, "Волшебник")).toBe("master");
    expect(spellProficiency(19, "Волшебник")).toBe("legendary");
  });

  it("жрец растёт доктринами: эксперт на 11, мастер на 19", () => {
    // Общая эвристика 7/15/19 давала жрецу эксперта на четыре уровня раньше.
    // Доктрина решает: у капеллана заклинательство растёт на 11 и 19 и до
    // легенды не доходит, у затворника — 7 / 15 / 19, как у прочих. Раньше
    // числа капеллана стояли у всех жрецов, и затворник терял легенду вовсе.
    const warpriest = { "cleric-doctrine": "doctrine-warpriest" };
    const cloistered = { "cleric-doctrine": "doctrine-cloistered" };
    expect(spellProficiency(10, "Жрец", warpriest)).toBe("trained");
    expect(spellProficiency(11, "Жрец", warpriest)).toBe("expert");
    expect(spellProficiency(18, "Жрец", warpriest)).toBe("expert");
    expect(spellProficiency(19, "Жрец", warpriest)).toBe("master");
    expect(spellProficiency(7, "Жрец", cloistered)).toBe("expert");
    expect(spellProficiency(15, "Жрец", cloistered)).toBe("master");
    expect(spellProficiency(19, "Жрец", cloistered)).toBe("legendary");
    // Доктрина не выбрана — берётся затворник. Выбора «без доктрины» в книге
    // нет: пустое поле означает незаполненный лист, а не жреца без
    // заклинательства, и раньше такой жрец до двадцатого уровня оставался
    // изученным — КС заклинаний был занижен на 6.
    expect(spellProficiency(19, "Жрец")).toBe("legendary");
    expect(spellProficiency(6, "Жрец")).toBe("trained");
    expect(spellProficiency(7, "Жрец")).toBe("expert");
  });
});

describe("Ячейки чародея", () => {
  it("на одну больше в каждом круге, кроме десятого", () => {
    expect(fullCasterSlots(1, "Чародей")).toEqual({ 1: 3 });
    expect(fullCasterSlots(5, "Чародей")).toEqual({ 1: 4, 2: 4, 3: 3 });
    expect(fullCasterSlots(20, "Чародей")[10]).toBe(1);
    // Бард и друид — по общей таблице.
    expect(fullCasterSlots(5, "Бард")).toEqual({ 1: 3, 2: 3, 3: 2 });
  });
});

describe("Сборка записи", () => {
  it("prepared-класс получает слоты по таблице", () => {
    const e = buildEntryForCharacter("c1", "Волшебник", 5);
    expect(e).toBeTruthy();
    expect(e!.castingType).toBe("prepared");
    expect(e!.slotsPerRank).toEqual({ 1: 3, 2: 3, 3: 2 });
  });
  it("фокусёр (не полный заклинатель) — без ячеек", () => {
    const e = buildEntryForCharacter("c1", "Монах", 5);
    expect(e!.slotsPerRank).toEqual({});
  });
  it("не-заклинатель → null", () => {
    expect(buildEntryForCharacter("c1", "Варвар", 5)).toBe(null);
  });
});

describe("Инициализация состояния", () => {
  it("prepared → слоты подготовки; фокус по классу", () => {
    const st = initMagicState("c1", "Жрец", 3)!;
    expect(st.prepared.length).toBe(5); // r1:3 + r2:2
    expect(st.spont.length).toBe(0);
    expect(st.focus.max).toBe(1);
  });
  it("spontaneous → пулы; репертуар пуст", () => {
    const st = initMagicState("c1", "Чародей", 3)!;
    // У чародея ячеек на одну больше, чем у прочих полных заклинателей.
    expect(st.spont.find((p) => p.rank === 1)?.total).toBe(4);
    expect(st.prepared.length).toBe(0);
    expect(st.repertoire).toEqual([]);
  });
  it("не-заклинатель → null", () => {
    expect(initMagicState("c1", "Плут", 3)).toBe(null);
  });
});

describe("Пересборка под уровень (level up между сессиями)", () => {
  it("сохраняет назначения и расход при добавлении слотов", () => {
    let st = initMagicState("c1", "Волшебник", 1)!; // {1:2}
    st = {
      ...st,
      prepared: st.prepared.map((s, i) =>
        i === 0 ? { ...s, spellId: "force-barrage", expended: true } : s
      ),
    };
    const up = reconcileToLevel(st, "Волшебник", 3); // {1:3, 2:2}
    expect(up.entry.slotsPerRank).toEqual({ 1: 3, 2: 2 });
    const kept = up.prepared.find((s) => s.rank === 1 && s.index === 0);
    expect(kept?.spellId).toBe("force-barrage");
    expect(kept?.expended).toBe(true);
    expect(up.prepared.length).toBe(5);
  });
  it("спонтанный: расход не превышает нового тотала", () => {
    let st = initMagicState("c1", "Бард", 3)!;
    st = {
      ...st,
      spont: st.spont.map((p) => (p.rank === 1 ? { ...p, used: 3 } : p)),
    };
    const same = reconcileToLevel(st, "Бард", 3);
    expect(same.spont.find((p) => p.rank === 1)?.used).toBe(3);
  });
});
