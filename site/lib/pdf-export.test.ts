import { describe, it, expect } from "vitest";
import { buildCharacterPdf, type PdfBlock } from "@/lib/pdf-export";
import type { Pf2eCharacter } from "@/lib/models";

/**
 * Выгрузка листа в PDF.
 *
 * Проверки идут от готового листа назад: сколько страниц вышло и не наезжают
 * ли карточки друг на друга. Обе беды были в прежней выгрузке: «Мировоззрение»
 * печаталось поверх строки уровня, а лист занимал две страницы, из которых
 * вторая была почти пустой.
 */

const SKILL_NAMES = [
  "Акробатика", "Аркана", "Атлетика", "Дипломатия", "Запугивание", "Знание",
  "Изготовление", "Ловкость рук", "Оккультизм", "Медицина", "Обман",
  "Общество", "Природа", "Религия", "Скрытность", "Спектакль", "Выживание",
];

/** Персонаж, заведённый руками: пустые строки и нули, ничего не заполнено. */
function blank(): Pf2eCharacter {
  return {
    id: "blank", name: "", playerName: "", heritage: "", background: "",
    characterClass: "", size: "", alignment: "", traits: "", deity: "",
    level: 1, heroPoints: 0,
    strength: 10, dexterity: 10, constitution: 10,
    intelligence: 10, wisdom: 10, charisma: 10,
    classDc: 0, initiative: 0, ac: 10, acBase: 10, acArmor: 0, acShield: 0,
    acBonus: 0, armorCheckPenalty: 0, armorType: "", shield: "",
    fortitude: 0, fortitudeBase: 0, fortitudeAbility: 0, fortitudeItem: 0, fortitudeTemp: 0,
    reflex: 0, reflexBase: 0, reflexAbility: 0, reflexItem: 0, reflexTemp: 0,
    will: 0, willBase: 0, willAbility: 0, willItem: 0, willTemp: 0,
    hp: 0, hpMax: 0, hpCurrent: 0, hpTemp: 0, dying: 0, wounded: 0,
    speed: 25, perception: 0, senses: "", resistances: "", immunities: "",
    conditions: "", speedTypes: "", skills: [], feats: [],
    meleeAttacks: [], rangedAttacks: [],
    weaponProficiencies: [], armorProficiencies: [],
    spells: [], focuses: [], spellDc: 0, spellSlots: {}, languages: "",
    updatedAt: "2026-01-01T00:00:00.000Z",
  } as unknown as Pf2eCharacter;
}

function full(): Pf2eCharacter {
  return {
    ...blank(),
    name: "Гром",
    playerName: "Аня",
    heritage: "Дварф",
    background: "Стражник",
    characterClass: "Воин",
    size: "Средний",
    alignment: "ЗН",
    deity: "Тораг",
    level: 5,
    heroPoints: 1,
    strength: 18, dexterity: 12, constitution: 14,
    intelligence: 10, wisdom: 12, charisma: 10,
    classDc: 21,
    acBase: 10, acArmor: 4, acShield: 0,
    hpMax: 78, hpCurrent: 61,
    speed: 25,
    senses: "Тёмное зрение",
    resistances: "Огонь 5",
    languages: "Общий, Дварфийский",
    skills: SKILL_NAMES.map((name, i) => ({
      name, total: 0, ability: i % 3, item: 0, temp: 0,
      proficiencyLevel: (i % 4 === 0 ? "expert" : "trained") as never,
    })),
    feats: ["diehard", "toughness", "fleet", "assurance"],
    meleeAttacks: [
      { name: "Длинный меч +1", bonus: 15, damage: "1к8+6", traits: "универсальное к12" },
      { name: "Боевой топор", bonus: 13, damage: "1к8+4", traits: "рубящее" },
    ],
    rangedAttacks: [
      { name: "Составной лук", bonus: 11, damage: "1к8+2", traits: "убойное 10" },
    ],
    weaponProficiencies: [
      { name: "Простое", proficiencyLevel: "expert" },
      { name: "Воинское", proficiencyLevel: "expert" },
    ],
    armorProficiencies: [
      { name: "Лёгкая", proficiencyLevel: "expert" },
      { name: "Средняя", proficiencyLevel: "expert" },
    ],
  } as Pf2eCharacter;
}

/** Пересекаются ли две карточки на одной странице. */
function overlap(a: PdfBlock, b: PdfBlock): boolean {
  if (a.page !== b.page) return false;
  return (
    a.x < b.x + b.w && b.x < a.x + a.w &&
    a.y < b.y + b.h && b.y < a.y + a.h
  );
}

describe("выгрузка листа персонажа в PDF", () => {
  it("заполненный лист умещается на один A4", () => {
    const { layout } = buildCharacterPdf(full(), { today: new Date("2026-09-11") });
    expect(layout.pages).toBe(1);
  });

  it("пустой персонаж тоже даёт одну страницу", () => {
    const { layout } = buildCharacterPdf(blank(), {
      today: new Date("2026-09-11"),
    });
    expect(layout.pages).toBe(1);
  });

  it("карточки не наезжают друг на друга", () => {
    const { layout } = buildCharacterPdf(full(), { today: new Date("2026-09-11") });
    const collisions: string[] = [];
    for (let i = 0; i < layout.blocks.length; i++) {
      for (let j = i + 1; j < layout.blocks.length; j++) {
        if (overlap(layout.blocks[i], layout.blocks[j])) {
          collisions.push(
            `${layout.blocks[i].title || "без имени"} × ${layout.blocks[j].title || "без имени"}`,
          );
        }
      }
    }
    expect(collisions).toEqual([]);
  });

  it("ничего не вылезает за поля страницы", () => {
    const { layout } = buildCharacterPdf(full(), { today: new Date("2026-09-11") });
    const out = layout.blocks.filter(
      (b) => b.x < 9.9 || b.x + b.w > 200.1 || b.y < 9.9 || b.y + b.h > 283.1,
    );
    expect(out.map((b) => b.title)).toEqual([]);
  });

  it("на листе есть черты: прежняя выгрузка их теряла", () => {
    const { layout } = buildCharacterPdf(full(), { today: new Date("2026-09-11") });
    expect(layout.blocks.map((b) => b.title)).toContain("Черты");
  });

  it("лист добирается заметками до края A4, а не обрывается на середине", () => {
    const { layout } = buildCharacterPdf(full(), { today: new Date("2026-09-11") });
    const lowest = Math.max(
      ...layout.blocks.filter((b) => b.page === 1).map((b) => b.y + b.h),
    );
    expect(lowest).toBeGreaterThan(260);
  });

  it("выгрузка не падает без портрета и с испорченным портретом", () => {
    expect(() => buildCharacterPdf(full(), { portrait: "не картинка" })).not.toThrow();
    expect(() => buildCharacterPdf(full())).not.toThrow();
  });
});
