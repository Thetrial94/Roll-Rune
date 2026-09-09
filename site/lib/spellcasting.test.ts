import { describe, it, expect } from "vitest";
import {
  type SpellcastingEntry,
  spellDc,
  spellAttack,
  autoHeightenRank,
  buildPreparedSlots,
  prepareSpell,
  clearSlot,
  castPreparedSlot,
  uncastPreparedSlot,
  dailyResetPrepared,
  slotsUsed,
  slotsTotal,
  templateFromSlots,
  applyTemplate,
  buildSpontaneousPools,
  canCastSpontaneous,
  castSpontaneous,
  uncastSpontaneous,
  dailyResetSpontaneous,
  signatureCastableRanks,
  makeFocusPool,
  castFocus,
  refocus,
  dailyResetFocus,
  castInnate,
  dailyResetInnate,
  weeklyResetInnate,
  innateAtWill,
  canCastInnate,
  type InnateSpell,
  castFromStaff,
  rechargeStaff,
  type StaffState,
  castFromWand,
  dailyResetWand,
  type WandState,
  highestSlotRank,
} from "./spellcasting";

const preparedEntry: SpellcastingEntry = {
  id: "wiz",
  characterId: "c1",
  tradition: "arcane",
  castingType: "prepared",
  ability: "intelligence",
  proficiency: "trained",
  slotsPerRank: { 1: 2, 2: 1 },
};

const spontEntry: SpellcastingEntry = {
  id: "sorc",
  characterId: "c1",
  tradition: "arcane",
  castingType: "spontaneous",
  ability: "charisma",
  proficiency: "expert",
  slotsPerRank: { 1: 3, 2: 2 },
};

describe("КС и атака заклинанием", () => {
  it("spellDc = 10 + мод + (уровень + ранг владения)", () => {
    // уровень 5, мод +4, эксперт (4) → 10 + 4 + (5 + 4) = 23
    expect(spellDc(5, 4, "expert")).toBe(23);
    // нетренирован → владение 0
    expect(spellDc(5, 4, "untrained")).toBe(14);
    // тренирован (2): 10 + 3 + (3 + 2) = 18
    expect(spellDc(3, 3, "trained")).toBe(18);
  });
  it("spellAttack = мод + владение", () => {
    expect(spellAttack(5, 4, "expert")).toBe(13); // 4 + 9
    expect(spellAttack(1, 3, "trained")).toBe(6); // 3 + 3
  });
});

describe("Автоусиление (кантрипы/фокус)", () => {
  it("половина уровня вверх, минимум 1", () => {
    expect(autoHeightenRank(1)).toBe(1);
    expect(autoHeightenRank(2)).toBe(1);
    expect(autoHeightenRank(3)).toBe(2);
    expect(autoHeightenRank(4)).toBe(2);
    expect(autoHeightenRank(9)).toBe(5);
    expect(autoHeightenRank(20)).toBe(10);
    expect(autoHeightenRank(0)).toBe(1);
  });
});

describe("Подготовленные заклинания", () => {
  it("строит слоты по slotsPerRank", () => {
    const slots = buildPreparedSlots(preparedEntry);
    expect(slots.length).toBe(3);
    expect(slotsTotal(slots, 1)).toBe(2);
    expect(slotsTotal(slots, 2)).toBe(1);
  });

  it("подготовка кладёт заклинание, каст расходует конкретный слот", () => {
    let slots = buildPreparedSlots(preparedEntry);
    slots = prepareSpell(slots, 1, 0, "magic-missile");
    slots = prepareSpell(slots, 1, 1, "magic-missile"); // два одинаковых
    expect(slotsUsed(slots, 1)).toBe(0);
    slots = castPreparedSlot(slots, 1, 0);
    expect(slotsUsed(slots, 1)).toBe(1); // потрачен только один
    slots = castPreparedSlot(slots, 1, 1);
    expect(slotsUsed(slots, 1)).toBe(2); // второй тоже — два каста одного заклинания
  });

  it("нельзя потратить пустой слот", () => {
    let slots = buildPreparedSlots(preparedEntry);
    slots = castPreparedSlot(slots, 2, 0); // пусто
    expect(slotsUsed(slots, 2)).toBe(0);
  });

  it("undo возвращает слот, clear очищает", () => {
    let slots = buildPreparedSlots(preparedEntry);
    slots = prepareSpell(slots, 1, 0, "shield");
    slots = castPreparedSlot(slots, 1, 0);
    slots = uncastPreparedSlot(slots, 1, 0);
    expect(slotsUsed(slots, 1)).toBe(0);
    slots = clearSlot(slots, 1, 0);
    expect(slots.find((s) => s.rank === 1 && s.index === 0)?.spellId).toBe(null);
  });

  it("ежедневная подготовка снимает «потрачено», сохраняя заклинания", () => {
    let slots = buildPreparedSlots(preparedEntry);
    slots = prepareSpell(slots, 1, 0, "shield");
    slots = castPreparedSlot(slots, 1, 0);
    slots = dailyResetPrepared(slots);
    expect(slotsUsed(slots, 1)).toBe(0);
    expect(slots.find((s) => s.rank === 1 && s.index === 0)?.spellId).toBe("shield");
  });

  it("шаблон дня сохраняет и применяет расстановку", () => {
    let slots = buildPreparedSlots(preparedEntry);
    slots = prepareSpell(slots, 1, 0, "grease");
    slots = prepareSpell(slots, 2, 0, "web");
    const tmpl = templateFromSlots("Контроль", slots);
    expect(tmpl.assignments["1:0"]).toBe("grease");
    expect(tmpl.assignments["2:0"]).toBe("web");

    let fresh = buildPreparedSlots(preparedEntry);
    fresh = castPreparedSlot(prepareSpell(fresh, 1, 0, "x"), 1, 0);
    fresh = applyTemplate(fresh, tmpl);
    expect(fresh.find((s) => s.rank === 1 && s.index === 0)?.spellId).toBe("grease");
    expect(slotsUsed(fresh, 1)).toBe(0); // применение шаблона освежает
  });
});

describe("Спонтанные заклинания", () => {
  it("строит пулы по рангам", () => {
    const pools = buildSpontaneousPools(spontEntry);
    expect(pools.find((p) => p.rank === 1)?.total).toBe(3);
    expect(pools.find((p) => p.rank === 2)?.total).toBe(2);
  });

  it("каст ячейки ранга ≥ базового; нельзя ниже базового", () => {
    let pools = buildSpontaneousPools(spontEntry);
    // заклинание 1 круга из ячейки 2 круга (усиление) — можно
    expect(canCastSpontaneous(pools, 2, 1)).toBe(true);
    // заклинание 2 круга из ячейки 1 круга — нельзя
    expect(canCastSpontaneous(pools, 1, 2)).toBe(false);
    pools = castSpontaneous(pools, 1);
    expect(pools.find((p) => p.rank === 1)?.used).toBe(1);
  });

  it("нельзя кастовать, когда ячейки кончились", () => {
    let pools = buildSpontaneousPools(spontEntry);
    pools = castSpontaneous(pools, 2);
    pools = castSpontaneous(pools, 2);
    expect(canCastSpontaneous(pools, 2, 1)).toBe(false);
    // лишний каст ничего не ломает
    pools = castSpontaneous(pools, 2);
    expect(pools.find((p) => p.rank === 2)?.used).toBe(2);
  });

  it("undo и ежедневный сброс", () => {
    let pools = buildSpontaneousPools(spontEntry);
    pools = castSpontaneous(pools, 1);
    pools = uncastSpontaneous(pools, 1);
    expect(pools.find((p) => p.rank === 1)?.used).toBe(0);
    pools = castSpontaneous(castSpontaneous(pools, 2), 2);
    pools = dailyResetSpontaneous(pools);
    expect(pools.every((p) => p.used === 0)).toBe(true);
  });

  it("сигнатурное заклинание кастуется любым рангом ячейки ≥ базового", () => {
    let pools = buildSpontaneousPools(spontEntry);
    expect(signatureCastableRanks(pools, 1)).toEqual([1, 2]);
    // исчерпываем 1 круг (в пуле 3 ячейки)
    pools = castSpontaneous(castSpontaneous(castSpontaneous(pools, 1), 1), 1);
    expect(signatureCastableRanks(pools, 1)).toEqual([2]); // 1 круг исчерпан
    expect(signatureCastableRanks(pools, 2)).toEqual([2]);
  });
});

describe("Фокус", () => {
  it("пул ограничен 3, каст тратит, refocus восстанавливает 1", () => {
    let pool = makeFocusPool("c1", 5); // просят 5 → обрезается до 3
    expect(pool.max).toBe(3);
    expect(pool.current).toBe(3);
    pool = castFocus(castFocus(pool));
    expect(pool.current).toBe(1);
    pool = refocus(pool);
    expect(pool.current).toBe(2);
    // refocus не выше max
    pool = refocus(refocus(pool));
    expect(pool.current).toBe(3);
  });

  it("нельзя кастовать при 0 очков; дневной сброс до max", () => {
    let pool = makeFocusPool("c1", 1);
    pool = castFocus(pool);
    expect(pool.current).toBe(0);
    pool = castFocus(pool); // не уходит в минус
    expect(pool.current).toBe(0);
    pool = dailyResetFocus(pool);
    expect(pool.current).toBe(1);
  });
});

describe("Врождённые заклинания", () => {
  it("тратятся до usesPerDay и сбрасываются", () => {
    let spell: InnateSpell = {
      id: "angelic-magic-aasimar#0",
      characterId: "c1",
      featId: "angelic-magic-aasimar",
      name: "Облик гуманоида",
      rank: 2,
      tradition: "divine",
      usesPerDay: 2,
      used: 0,
    };
    spell = castInnate(spell);
    spell = castInnate(spell);
    expect(spell.used).toBe(2);
    spell = castInnate(spell); // сверх лимита — без изменений
    expect(spell.used).toBe(2);
    const [reset] = dailyResetInnate([spell]);
    expect(reset.used).toBe(0);
  });

  it("заклинание «по желанию» не считается и не кончается", () => {
    const atWill: InnateSpell = {
      id: "first-world-magic#0",
      characterId: "c1",
      featId: "first-world-magic",
      name: "Заговор Первого мира",
      rank: 0,
      tradition: "primal",
      used: 0,
    };
    expect(innateAtWill(atWill)).toBe(true);
    expect(canCastInnate(atWill)).toBe(true);
    expect(castInnate(atWill).used).toBe(0);
  });

  it("недельное ночным отдыхом не возвращается", () => {
    const weekly: InnateSpell = {
      id: "homeward-bound#0",
      characterId: "c1",
      featId: "homeward-bound",
      name: "Межпланарная телепортация",
      tradition: "primal",
      usesPerDay: 2,
      period: "week",
      used: 2,
    };
    expect(dailyResetInnate([weekly])[0].used).toBe(2);
    expect(weeklyResetInnate([weekly])[0].used).toBe(0);
  });
});

describe("Источники-предметы", () => {
  it("посох: каст тратит заряды = рангу, подготовка перезаряжает", () => {
    let staff: StaffState = { id: "s", name: "Посох огня", charges: 0, maxCharges: 0 };
    staff = rechargeStaff(staff, 3); // высшая ячейка 3 круга
    expect(staff.charges).toBe(3);
    let r = castFromStaff(staff, 2);
    expect(r.ok).toBe(true);
    expect(r.staff.charges).toBe(1);
    // не хватает зарядов на 2 круг
    r = castFromStaff(r.staff, 2);
    expect(r.ok).toBe(false);
    expect(r.staff.charges).toBe(1);
  });

  it("жезл: 1 каст в день", () => {
    let wand: WandState = { id: "w", name: "Жезл лечения", spellRank: 1, usedToday: false };
    let r = castFromWand(wand);
    expect(r.ok).toBe(true);
    r = castFromWand(r.wand);
    expect(r.ok).toBe(false);
    wand = dailyResetWand(r.wand);
    expect(castFromWand(wand).ok).toBe(true);
  });

  it("highestSlotRank игнорирует пустые ранги", () => {
    expect(highestSlotRank(preparedEntry)).toBe(2);
    expect(
      highestSlotRank({ ...preparedEntry, slotsPerRank: { 1: 0, 3: 1 } })
    ).toBe(3);
    expect(
      highestSlotRank({ ...preparedEntry, slotsPerRank: {} })
    ).toBe(0);
  });
});
