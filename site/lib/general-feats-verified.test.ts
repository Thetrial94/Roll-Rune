import { describe, expect, it } from "vitest";
import { generalFeats } from "@/lib/feats-data";
import { weaponRuneSlots, armorRuneSlots } from "@/lib/data";

/**
 * Общие черты, сверенные с Archives of Nethys 6 сентября 2026 года
 * (`type:Feat AND name:"…"`, только Core Rulebook).
 *
 * До сверки четыре черты обещали не то, что делают в книге:
 *
 *   • «Крепкое здоровье» обещало снижение состояния «Умирает» на 1 — на деле
 *     оно снижает СЛ проверки восстановления с 10 + значение до 9 + значение.
 *     Механика хитов при этом была верной;
 *   • «Быстрое восстановление» обещало +2 к спасброскам против болезней и ядов
 *     — в книге оно вдвое ускоряет лечение отдыхом и снижает ступень болезни
 *     на 2 при успехе и на 3 при критическом успехе;
 *   • «Лёгкий шаг» дописывал себе «не оставляете следов» — это чужая
 *     способность, у следопыта;
 *   • «Острый ум» терял мастера на 17 уровне.
 *
 * Проверяются не тексты целиком, а числа и ключевые слова: именно они и
 * расходились.
 */
const EXPECTED: { id: string; must: RegExp[]; mustNot?: RegExp[]; book: string }[] = [
  { id: "toughness", must: [/Максимум хитов растёт на ваш уровень/, /9 \+ значение/], mustNot: [/степень Умирания/i], book: "Toughness — max HP + level; recovery DC 9 + dying" },
  { id: "fleet", must: [/1,5 метра/], book: "Fleet — Speed +5 ft." },
  { id: "incredible-initiative", must: [/\+2/], book: "Incredible Initiative — +2 circumstance to initiative" },
  { id: "diehard", must: [/значении 5/, /не на 4/], book: "Diehard — die at dying 5, not 4" },
  { id: "canny-acumen", must: [/эксперт/i, /17 уровне/, /мастер/i], book: "Canny Acumen — expert, master at 17th" },
  { id: "adopted-ancestry", must: [/распространённый народ/], book: "Adopted Ancestry — choose a common ancestry" },
  { id: "untrained-improvisation", must: [/половине уровня/, /7 уровня/, /полному уровню/], book: "Untrained Improvisation — half level, full level at 7th" },
  { id: "fast-recovery", must: [/вдвое больше хитов/, /на 2/, /на 3/, /истощение/i], mustNot: [/\+2 к спасброскам/], book: "Fast Recovery — double HP from rest; stage −2 / −3" },
  { id: "feather-step", must: [/Шаг в труднопроходимую местность/], mustNot: [/следов/], book: "Feather Step — Step into difficult terrain" },
  { id: "incredible-investiture", must: [/с 10 до 12/], book: "Incredible Investiture — 10 → 12 invested items" },
  { id: "armor-proficiency", must: [/лёгкой/, /средней/, /тяжёлой/], book: "Armor Proficiency — light → medium → heavy" },
  { id: "breath-control", must: [/25 раз/, /\+1 ситуативный/, /критическим успехом/], book: "Breath Control — 25×, +1 vs inhaled, success → crit success" },
  { id: "ride", must: [/автоматически/, /приспешник/], book: "Ride — Command to move auto-succeeds; mount acts on your turn" },
  { id: "shield-block", must: [/твёрдост/i], book: "Shield Block — shield prevents damage equal to its Hardness" },
  { id: "weapon-proficiency", must: [/простым/, /воинским/, /продвинутым/], book: "Weapon Proficiency — simple → martial → one advanced" },
  { id: "ancestral-paragon", must: [/расовую черту 1 уровня/], book: "Ancestral Paragon — a 1st-level ancestry feat" },
  { id: "expeditious-search", must: [/вдвое меньше времени/, /вчетверо/], book: "Expeditious Search — half the time, four times as fast at legendary" },
];

describe("общие черты сверены с книгой", () => {
  const byId = new Map(generalFeats.map((f) => [f.id, f]));

  it("сверены все общие черты набора, а не выборка", () => {
    expect(EXPECTED.length).toBe(generalFeats.length);
    const missing = generalFeats
      .filter((f) => !EXPECTED.some((e) => e.id === f.id))
      .map((f) => f.id);
    expect(missing, "черта есть, а сверки нет").toEqual([]);
  });

  for (const e of EXPECTED) {
    it(`${e.id}: ${e.book}`, () => {
      const feat = byId.get(e.id);
      expect(feat, `нет черты ${e.id}`).toBeTruthy();
      for (const re of e.must) {
        expect(feat!.effect, `не сказано: ${re}`).toMatch(re);
      }
      for (const re of e.mustNot ?? []) {
        expect(feat!.effect, `сказано лишнее: ${re}`).not.toMatch(re);
      }
    });
  }
});

describe("подписи рун обещают то, что считают", () => {
  it("руна стойкости даёт все спасброски, а не одну Стойкость", () => {
    // Расчёт всегда прибавлял бонус ко всем трём спасброскам — по книге, — а
    // подпись обещала одну треть этого.
    const slot = armorRuneSlots.find((s) => s.key === "resilience")!;
    for (const choice of slot.choices) {
      expect(choice.description, choice.value).toMatch(/всем спасброскам/);
      expect(choice.description, choice.value).not.toMatch(/спасброскам Стойкости/);
    }
  });

  it("руна защиты и точности обещают КД и атаку", () => {
    const protection = armorRuneSlots.find((s) => s.key === "protection")!;
    expect(protection.choices.map((c) => c.description).join(" ")).toMatch(/к КД/);
    const accuracy = weaponRuneSlots.find((s) => s.key === "accuracy")!;
    expect(accuracy.choices.map((c) => c.description).join(" ")).toMatch(
      /к броскам атаки/,
    );
  });
});
