import { describe, expect, it } from "vitest";
import { classFeaturesByClass } from "@/lib/feats-data";
import { CLASSES } from "@/lib/validation";

/**
 * Таблицы классов, сверенные с Archives of Nethys в legacy-режиме
 * (`Classes.aspx?ID=<N>&NoRedirect=1`) 6 сентября 2026 года.
 *
 * До сверки в наборе были пришиты только следопыт и изобретатель, и остальные
 * десять классов тихо расходились с книгой. Ошибки были не в механике —
 * эффекты почти везде описаны верно, — а в названиях и расстановке, и заметить
 * их иначе было нельзя:
 *
 *   • варвар получал на 3 уровне «Яростную поступь» (это классовая черта, а не
 *     особенность) вместо «Отказа в преимуществе», нёс лишнюю «Вспыльчивость»
 *     на первом и терял «Быструю ярость» на семнадцатом;
 *   • у чемпиона особенность 3 уровня звалась «Благословением преданного», и
 *     мастер повышения, искавший «Божественного союзника», не давал выбора
 *     вовсе; на девятом не хватало «Несокрушимости» и «Божественной кары», на
 *     одиннадцатом — «Возвышения», на первом — кодекса, оружия и реакции;
 *   • «Решимость» шести классов носила шесть разных выдуманных имён: «Сердце
 *     исполнителя», «Дикая воля», «Твёрдость веры», «Величественная воля»,
 *     «Выдающаяся воля», а у плута «Крепкая стойкость» звалась «Стойкостью
 *     плута».
 *
 * Проверяется английское название — по нему особенность ищут в книге, и именно
 * оно расходилось. Строки таблицы, общие для всех классов (происхождение,
 * классовые и общие черты, таланты навыков, повышения характеристик, круги
 * заклинаний), в наборе не заводятся: их выдаёт сам мастер повышения.
 */
const BOOK: Record<string, Record<number, string[]>> = {
  варвар: {
    1: ["Rage", "Instinct"],
    3: ["Deny Advantage"],
    5: ["Brutality"],
    7: ["Juggernaut", "Weapon Specialization"],
    9: ["Lightning Reflexes", "Raging Resistance"],
    11: ["Mighty Rage"],
    13: ["Greater Juggernaut", "Medium Armor Expertise", "Weapon Fury"],
    15: ["Greater Weapon Specialization", "Indomitable Will"],
    17: ["Heightened Senses", "Quick Rage"],
    19: ["Armor of Fury", "Devastator"],
  },
  бард: {
    1: ["Occult Spellcasting", "Spell Repertoire", "Composition Spells", "Muse"],
    3: ["Lightning Reflexes", "Signature Spells"],
    7: ["Expert Spellcaster"],
    9: ["Great Fortitude", "Resolve"],
    11: ["Bard Weapon Expertise", "Vigilant Senses"],
    13: ["Light Armor Expertise", "Weapon Specialization"],
    15: ["Master Spellcaster"],
    17: ["Greater Resolve"],
    19: ["Legendary Spellcaster", "Magnum Opus"],
  },
  чемпион: {
    // Книга пишет одной строкой «deity and cause»; в наборе это два выбора,
    // потому что приложение спрашивает божество и стезю по отдельности.
    1: [
      "Champion's Code",
      "Deity",
      "Cause",
      "Deific Weapon",
      "Champion's Reaction",
      "Devotion Spells",
      "Shield Block",
    ],
    3: ["Divine Ally"],
    5: ["Weapon Expertise"],
    7: ["Armor Expertise", "Weapon Specialization"],
    9: ["Champion Expertise", "Divine Smite", "Juggernaut", "Lightning Reflexes"],
    11: ["Alertness", "Divine Will", "Exalt"],
    13: ["Armor Mastery", "Weapon Mastery"],
    15: ["Greater Weapon Specialization"],
    17: ["Champion Mastery", "Legendary Armor"],
    19: ["Hero's Defiance"],
  },
  жрец: {
    1: ["Deity", "Divine Spellcasting", "Divine Font", "Doctrine"],
    3: ["Second Doctrine"],
    5: ["Alertness"],
    7: ["Third Doctrine"],
    9: ["Resolve"],
    11: ["Fourth Doctrine", "Lightning Reflexes"],
    13: ["Divine Defense", "Weapon Specialization"],
    15: ["Fifth Doctrine"],
    19: ["Final Doctrine", "Miraculous Spell"],
  },
  друид: {
    1: [
      "Primal Spellcasting",
      "Anathema",
      "Druidic Language",
      "Druidic Order",
      "Shield Block",
      "Wild Empathy",
    ],
    3: ["Alertness", "Great Fortitude"],
    5: ["Lightning Reflexes"],
    7: ["Expert Spellcaster"],
    11: ["Druid Weapon Expertise", "Resolve"],
    13: ["Medium Armor Expertise", "Weapon Specialization"],
    15: ["Master Spellcaster"],
    19: ["Legendary Spellcaster", "Primal Hierophant"],
  },
  воин: {
    1: ["Attack of Opportunity", "Shield Block"],
    3: ["Bravery"],
    5: ["Fighter Weapon Mastery"],
    7: ["Battlefield Surveyor", "Weapon Specialization"],
    9: ["Combat Flexibility", "Juggernaut"],
    11: ["Armor Expertise", "Fighter Expertise"],
    13: ["Weapon Legend"],
    15: ["Evasion", "Greater Weapon Specialization", "Improved Flexibility"],
    17: ["Armor Mastery"],
    19: ["Versatile Legend"],
  },
  монах: {
    1: ["Flurry of Blows", "Powerful Fist"],
    3: ["Incredible Movement", "Mystic Strikes"],
    5: ["Alertness", "Expert Strikes"],
    7: ["Incredible Movement", "Path to Perfection", "Weapon Specialization"],
    9: ["Metal Strikes", "Monk Expertise"],
    11: ["Incredible Movement", "Second Path to Perfection"],
    13: ["Graceful Mastery", "Master Strikes"],
    15: [
      "Greater Weapon Specialization",
      "Incredible Movement",
      "Third Path to Perfection",
    ],
    17: ["Adamantine Strikes", "Graceful Legend"],
    19: ["Incredible Movement", "Perfected Form"],
  },
  плут: {
    1: ["Rogue's Racket", "Sneak Attack", "Surprise Attack"],
    3: ["Deny Advantage"],
    5: ["Sneak Attack", "Weapon Tricks"],
    7: ["Evasion", "Vigilant Senses", "Weapon Specialization"],
    9: ["Debilitating Strike", "Great Fortitude"],
    11: ["Rogue Expertise", "Sneak Attack"],
    13: [
      "Improved Evasion",
      "Incredible Senses",
      "Light Armor Expertise",
      "Master Tricks",
    ],
    15: ["Double Debilitation", "Greater Weapon Specialization"],
    17: ["Slippery Mind", "Sneak Attack"],
    19: ["Light Armor Mastery", "Master Strike"],
  },
  следопыт: {
    1: ["Hunt Prey", "Hunter's Edge"],
    3: ["Iron Will"],
    5: ["Ranger Weapon Expertise", "Trackless Step"],
    7: ["Evasion", "Vigilant Senses", "Weapon Specialization"],
    9: ["Nature's Edge", "Ranger Expertise"],
    11: ["Juggernaut", "Medium Armor Expertise", "Wild Stride"],
    13: ["Weapon Mastery"],
    15: ["Greater Weapon Specialization", "Improved Evasion", "Incredible Senses"],
    17: ["Masterful Hunter"],
    19: ["Second Skin", "Swift Prey"],
  },
  чародей: {
    1: ["Bloodline", "Sorcerer Spellcasting", "Spell Repertoire"],
    3: ["Signature Spells"],
    5: ["Magical Fortitude"],
    7: ["Expert Spellcaster"],
    9: ["Lightning Reflexes"],
    11: ["Alertness", "Weapon Expertise"],
    13: ["Defensive Robes", "Weapon Specialization"],
    15: ["Master Spellcaster"],
    17: ["Resolve"],
    19: ["Bloodline Paragon", "Legendary Spellcaster"],
  },
  волшебник: {
    1: ["Arcane Spellcasting", "Arcane School", "Arcane Thesis", "Arcane Bond"],
    5: ["Lightning Reflexes"],
    7: ["Expert Spellcaster"],
    9: ["Magical Fortitude"],
    11: ["Alertness", "Wizard Weapon Expertise"],
    13: ["Defensive Robes", "Weapon Specialization"],
    15: ["Master Spellcaster"],
    17: ["Resolve"],
    19: ["Archwizard's Spellcraft", "Legendary Spellcaster"],
  },
  изобретатель: {
    1: ["Innovation", "Overdrive", "Explode", "Peerless Inventor", "Shield Block"],
    3: ["Expert Overdrive", "Reconfigure"],
    5: ["Inventor Weapon Expertise"],
    7: [
      "Breakthrough Innovation",
      "Lightning Reflexes",
      "Master Overdrive",
      "Weapon Specialization",
    ],
    9: ["Inventive Expertise", "Offensive Boost"],
    11: ["Medium Armor Expertise", "Resolve"],
    13: ["Alertness", "Complete Reconfiguration", "Inventor Weapon Mastery"],
    15: [
      "Greater Weapon Specialization",
      "Legendary Overdrive",
      "Revolutionary Innovation",
    ],
    17: ["Inventive Mastery", "Juggernaut"],
    19: ["Infinite Invention", "Medium Armor Mastery"],
  },
};

/** Английское название из скобок: «Ярость (Rage)» → «Rage». */
function englishName(name: string): string {
  const match = name.match(/\(([^()]+)\)$/);
  return match ? match[1] : name;
}

describe("таблицы классов сверены с книгой", () => {
  it("сверены все двенадцать классов, а не выборка", () => {
    expect(Object.keys(BOOK).sort()).toEqual(
      CLASSES.map((c) => c.toLowerCase()).sort(),
    );
  });

  for (const [className, table] of Object.entries(BOOK)) {
    it(`${className}: особенности стоят на тех уровнях, что в книге`, () => {
      const ours: Record<number, string[]> = {};
      for (const feature of classFeaturesByClass[className] ?? []) {
        (ours[feature.level] ??= []).push(englishName(feature.name));
      }
      expect(
        Object.keys(ours).map(Number).sort((a, b) => a - b),
        "уровни, на которых класс что-то даёт",
      ).toEqual(Object.keys(table).map(Number).sort((a, b) => a - b));
      for (const [level, names] of Object.entries(table)) {
        expect([...(ours[Number(level)] ?? [])].sort(), `${className}, ур. ${level}`)
          .toEqual([...names].sort());
      }
    });
  }
});
