import { describe, expect, it } from "vitest";
import { skillFeats } from "@/lib/feats-data";
import { SKILL_FEAT_SKILL, rankForLevel } from "@/lib/feat-prerequisites";

/**
 * Черты навыков с числами, сверенные с Archives of Nethys 6 сентября 2026 года
 * (`type:Feat AND name:"…"`, только Core Rulebook, кроме особо помеченных).
 *
 * Сверялись сорок две черты, у которых в тексте есть числа: именно там ошибка
 * заметна и что-то меняет. Половина оказалась верна дословно — вся «быстрая»
 * семья, лестницы Ремесла и Спектакля, лечение. Четырнадцать не сошлись:
 *
 *   • «Быстрый прыжок» обещал прыжок на «модификатор Силы + 1,5 метра» — в
 *     книге он просто делает Высокий и Длинный прыжок одним действием;
 *   • «Автоматические знания» давали свободное действие раз в день с бонусом
 *     +2, а книга даёт раз в раунд и требует применить «Уверенность»;
 *   • «Придворная грация» давала +2 к Дипломатии с аристократами, а в книге
 *     она позволяет Обществом производить впечатление на аристократа и
 *     выдавать себя за него — и требует Общества, а не Дипломатии;
 *   • «Кошачье падение» знало только первую ступень лестницы 3 / 7,5 / 15
 *     метров и не знало, что легенда не получает урона вовсе;
 *   • «Быстрый ремонт» сдвигал ступени на ранг: три действия он даёт мастеру,
 *     а не эксперту, и одно — легенде, а не мастеру;
 *   • «Устрашающее мастерство» автоматически деморализовало всех врагов
 *     вокруг вместо +1 ситуативного к Запугиванию;
 *   • «Болтун» выдумывал штраф −2 цели вместо снижения её бонуса с +4 до +2;
 *   • «Быстрая маскировка» знала только одну ступень из трёх;
 *   • «Запасная личина» надевалась одним действием вместо трёх;
 *   • «Медицинские изыскания» и «Шарлатан» описывали не то, что в книге;
 *
 * и две черты оказались выдуманными двойниками настоящих, уже лежавших в
 * наборе: «Быстрая скрытность» — двойник «Стремительной скрытности» (да ещё
 * первого уровня вместо седьмого), «Мастер знаний» — двойник «Безошибочных
 * знаний». Обе удалены.
 */
const EXPECTED: { id: string; must: RegExp[]; mustNot?: RegExp[]; book: string }[] = [
  { id: "quick-jump", must: [/одно действие вместо двух/, /разбег/i], mustNot: [/модификатору Силы/], book: "Quick Jump — High/Long Jump as 1 action, no Stride" },
  { id: "automatic-knowledge", must: [/раз в раунд/, /Уверенность/], mustNot: [/раз в день/, /\+2/], book: "Automatic Knowledge — free action once per round, must use Assurance" },
  { id: "courtly-grace", must: [/Общество/, /аристократа/], mustNot: [/\+2 к Дипломатии/], book: "Courtly Graces — Society to Make an Impression / Impersonate a noble" },
  { id: "cat-fall", must: [/3 метра/, /7,5 метра/, /15 метров/, /урона от падения не получает/], book: "Cat Fall — 10 / 25 / 50 ft. shorter; legendary no damage" },
  { id: "quick-repair", must: [/1 минуту/, /мастера Ремесла — три действия/, /легенды — одно/], book: "Quick Repair — 1 minute; master 3 actions; legendary 1 action" },
  { id: "intimidating-prowess", must: [/\+1 ситуативный/, /Силе 20/, /\+2/], mustNot: [/автоматически/], book: "Intimidating Prowess — +1, +2 at Str 20 and master" },
  { id: "confabulator", must: [/с \+4 до \+2/, /до \+1/, /не получает вовсе/], book: "Confabulator — reduce +4 bonus to +2 / +1 / none" },
  { id: "quick-disguise", must: [/5 минут/, /1 минуту/, /три действия/], book: "Quick Disguise — half time; master one-tenth; legendary 3 actions" },
  { id: "backup-disguise", must: [/из трёх действий/, /из двух/, /одно/], mustNot: [/вместо 10 минут/], book: "Backup Disguise — 3 actions; master 2; legendary 1" },
  { id: "intimidating-glare", must: [/слуховое/, /зрительное/], book: "Intimidating Glare — Demoralize loses auditory, gains visual" },
  { id: "medical-researcher", must: [/Медицину вместо Ремесла/], book: "Medical Researcher — use Medicine instead of Crafting (Legends)" },
  { id: "charlatan", must: [/магический предмет/, /Обмана/], book: "Charlatan — Deception to look like you cast the spell (Gods & Magic)" },

  /* --- Эти сверку прошли дословно; записаны, чтобы не разъехались --- */
  { id: "swift-sneak", must: [/полной [Сс]корост/], book: "Swift Sneak — full Speed when you Sneak (master in Stealth)" },
  { id: "unmistakable-lore", must: [/критический провал/i], book: "Unmistakable Lore — critical failure becomes failure" },
  { id: "quick-squeeze", must: [/1,5 метра/, /3 метра/], book: "Quick Squeeze — 5 ft. per round, 10 on crit" },
  { id: "quick-climb", must: [/1,5 метра/, /3 метра/], book: "Quick Climb — +5 ft. on success, +10 on crit" },
  { id: "magical-shorthand", must: [/10 минут/, /5 минут/, /1 минута/], book: "Magical Shorthand — 10 / 5 / 1 minutes per spell level" },
  { id: "continual-recovery", must: [/10 минут/], book: "Continual Recovery — immune for 10 minutes instead of 1 hour" },
  { id: "specialty-crafting", must: [/\+1/, /\+2/], book: "Specialty Crafting — +1, +2 at master" },
  { id: "virtuosic-performer", must: [/\+1/, /\+2/], book: "Virtuosic Performer — +1, +2 at master" },
  { id: "experienced-tracker", must: [/−5/, /мастер/i], book: "Experienced Tracker — full Speed at −5; no penalty at master" },
];

describe("черты навыков с числами сверены с книгой", () => {
  const byId = new Map(skillFeats.map((f) => [f.id, f]));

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

  it("выдуманных двойников настоящих черт в наборе нет", () => {
    // «Быстрая скрытность» и «Мастер знаний» дублировали «Стремительную
    // скрытность» и «Безошибочные знания», которые в наборе уже были.
    expect(byId.has("quick-sneak")).toBe(false);
    expect(byId.has("lore-master")).toBe(false);
    expect(byId.has("swift-sneak")).toBe(true);
    expect(byId.has("unmistakable-lore")).toBe(true);
  });

  it("у «Стремительной скрытности» книжный уровень и ранг", () => {
    // Двойник стоял первым уровнем, то есть требовал всего лишь обученности.
    const feat = byId.get("swift-sneak")!;
    expect(feat.level).toBe(7);
    expect(SKILL_FEAT_SKILL[feat.id]).toBe("Скрытность");
    expect(rankForLevel(feat.level)).toBe("master");
  });
});
