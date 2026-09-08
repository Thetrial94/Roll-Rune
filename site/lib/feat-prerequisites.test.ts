import { describe, it, expect } from "vitest";

import { skillFeats, generalFeats, getFeatById } from "./feats-data";
import {
  allClassFeats,
  allRaceFeats,
  TERRAIN_OPTIONS,
  PREY_OPTIONS,
} from "./feats-data-extended";
import { CLASS_CHOICES } from "./class-choices";
import { getDefaultSkills } from "./skills";
import {
  ANY_SKILL,
  FEAT_CHOICE_REQ,
  FEAT_FEAT_REQ,
  FEAT_SKILL_REQ,
  LORE_SKILL,
  RANK_ORDER,
  SKILL_FEAT_SKILL,
  TRADITION_SKILL,
  featRequirement,
  rankForLevel,
  skillRequirementLabel,
} from "./feat-prerequisites";

const APP_SKILLS = [
  "Акробатика",
  "Аркана",
  "Атлетика",
  "Дипломатия",
  "Запугивание",
  "Изготовление",
  "Ловкость рук",
  "Оккультизм",
  "Медицина",
  "Обман",
  "Общество",
  "Природа",
  "Религия",
  "Скрытность",
  "Спектакль",
  "Выживание",
];

describe("требования черт навыков", () => {
  it("у каждой черты навыка требование есть", () => {
    // Черта навыка без требования — то, чего в правилах не бывает. Требование
    // бывает трёх видов: навык с рангом, характеристика («Обучение навыку» —
    // Интеллект 12) или другая черта («Безбожное исцеление» — «Медицина в
    // бою»).
    const without = skillFeats.filter((f) => {
      const req = featRequirement(f);
      return !SKILL_FEAT_SKILL[f.id] && !req.ability && !req.featId;
    });
    expect(without.map((f) => f.id)).toEqual([]);
  });

  it("навык либо настоящий, либо честно помечен как выбор", () => {
    for (const [id, skill] of Object.entries(SKILL_FEAT_SKILL)) {
      const known =
        APP_SKILLS.includes(skill) ||
        skill === ANY_SKILL ||
        skill === TRADITION_SKILL ||
        skill === LORE_SKILL;
      expect(known, `${id}: ${skill}`).toBe(true);
    }
  });

  it("в таблице нет черт, которых нет в справочнике", () => {
    const ids = new Set(skillFeats.map((f) => f.id));
    const stale = Object.keys(SKILL_FEAT_SKILL).filter((id) => !ids.has(id));
    expect(stale).toEqual([]);
  });

  it("ранг растёт лестницей по уровню черты", () => {
    expect(rankForLevel(1)).toBe("trained");
    expect(rankForLevel(2)).toBe("expert");
    expect(rankForLevel(7)).toBe("master");
    expect(rankForLevel(15)).toBe("legendary");
  });

  it("лестница совпадает с требованиями, записанными в тексте черты", () => {
    // 24 черты держали требование словами внутри описания. Ранг, выведенный
    // из уровня, обязан совпадать с тем, что написано, — иначе лестница
    // выдумана, а не взята из книги.
    const RU: Record<string, string> = {
      изучено: "trained",
      эксперт: "expert",
      мастер: "master",
      легенда: "legendary",
    };
    let checked = 0;
    for (const feat of skillFeats) {
      const m = /Требование:\s*([^(]+)\(([^)]+)\)/.exec(feat.effect);
      if (!m) continue;
      const expected = RU[m[2].trim()];
      if (!expected) continue;
      checked++;
      expect(rankForLevel(feat.level), feat.id).toBe(expected);
    }
    expect(checked).toBeGreaterThanOrEqual(20);
  });

  it("требование собирается целиком", () => {
    const catFall = skillFeats.find((f) => f.id === "cat-fall")!;
    const req = featRequirement(catFall);
    expect(req.level).toBe(1);
    expect(req.skill).toEqual({ name: "Акробатика", rank: "trained" });
    expect(skillRequirementLabel(req)).toBe("Акробатика — обучен");

    const scare = skillFeats.find((f) => f.id === "scare-to-death")!;
    expect(featRequirement(scare).skill).toEqual({
      name: "Запугивание",
      rank: "legendary",
    });
  });

  it("выбор навыка не выдаётся за конкретный", () => {
    const assurance = skillFeats.find((f) => f.id === "assurance-skill")!;
    const req = featRequirement(assurance);
    expect(req.skillIsChoice).toBe(true);
    expect(skillRequirementLabel(req)).toBe("любой навык — обучен");

    const recognize = skillFeats.find((f) => f.id === "recognize-spell")!;
    expect(skillRequirementLabel(featRequirement(recognize))).toBe(
      "навык традиции — обучен",
    );
  });

  it("у классовых и расовых черт требование — класс или народ", () => {
    const req = featRequirement({
      id: "x",
      name: "x",
      englishName: "x",
      type: "class",
      level: 4,
      description: "",
      effect: "",
      className: "следопыт",
      tags: [],
    });
    expect(req.className).toBe("следопыт");
    expect(req.skill).toBeUndefined();
  });

  it("ранги сравнимы между собой", () => {
    expect(RANK_ORDER.untrained).toBeLessThan(RANK_ORDER.trained);
    expect(RANK_ORDER.expert).toBeLessThan(RANK_ORDER.master);
    expect(RANK_ORDER.master).toBeLessThan(RANK_ORDER.legendary);
  });

  it("общие черты справочник не ломают", () => {
    for (const feat of generalFeats) {
      expect(() => featRequirement(feat)).not.toThrow();
    }
  });
});

describe("цепочки черт", () => {
  it("базовая черта существует и стоит ниже уровнем", () => {
    const all = new Map(
      [...skillFeats, ...generalFeats, ...allClassFeats, ...allRaceFeats].map(
        (f) => [f.id, f],
      ),
    );
    for (const [id, need] of Object.entries(FEAT_FEAT_REQ)) {
      const feat = all.get(id);
      expect(feat, `нет черты ${id}`).toBeDefined();
      const baseIds = typeof need === "string" ? [need] : need;
      expect(baseIds.length, `пустое требование у ${id}`).toBeGreaterThan(0);
      for (const baseId of baseIds) {
        const base = all.get(baseId);
        expect(base, `нет базовой черты ${baseId} для ${id}`).toBeDefined();
        if (feat && base) {
          // Равный уровень бывает по книге: «Нет! Нет! Я тебя создал!» и
          // «Опытный образец спутника» у изобретателя оба первого уровня.
          expect(base.level, `${id} ← ${baseId}`).toBeLessThanOrEqual(
            feat.level,
          );
        }
      }
    }
  });

  it("требование по чертам попадает в разбор", () => {
    const all = new Map(
      [...skillFeats, ...generalFeats, ...allClassFeats].map((f) => [f.id, f]),
    );
    const mercy = all.get("greater-mercy");
    expect(mercy).toBeDefined();
    expect(featRequirement(mercy!).featId).toBe("mercy");
  });

  it("ступени не зациклены", () => {
    for (const [id] of Object.entries(FEAT_FEAT_REQ)) {
      const seen = new Set<string>();
      // Обход в глубину с путём: ромб (две ветки сходятся на общей базовой
      // черте) циклом не считается, а вот возврат на саму себя — считается.
      const walk = (cur: string, path: string[]): void => {
        expect(path.includes(cur), `цикл на ${id}: ${[...path, cur].join(" → ")}`).toBe(
          false,
        );
        seen.add(cur);
        const need = FEAT_FEAT_REQ[cur];
        if (!need) return;
        for (const next of typeof need === "string" ? [need] : need) {
          walk(next, [...path, cur]);
        }
      };
      walk(id, []);
    }
  });
});

describe("вид добычи как замена местности", () => {
  it("варианты не пересекаются с местностями и помечены приставкой", () => {
    const terrainIds = new Set(TERRAIN_OPTIONS.map((t) => t.id));
    for (const prey of PREY_OPTIONS) {
      expect(prey.id.startsWith("prey-"), prey.id).toBe(true);
      expect(terrainIds.has(prey.id), prey.id).toBe(false);
      expect(prey.description.length).toBeGreaterThan(20);
    }
    expect(PREY_OPTIONS.length).toBeGreaterThanOrEqual(10);
  });
});

/*
 * Цепочки и навыки, найденные сверкой по AoN 5 сентября. Цепочки собирались
 * по приставкам английских названий, и мимо прошло то, где приставка другая
 * или базовая черта зовётся иначе.
 */
describe("цепочки черт, найденные сверкой", () => {
  const req = (id: string) => {
    const feat = getFeatById(id);
    expect(feat, `нет черты ${id}`).toBeTruthy();
    return featRequirement(feat!);
  };

  it("«Образцовый полевой лекарь» требует «Медицину в бою»", () => {
    // «Prerequisites Battle Medicine; Master in Medicine».
    const r = req("paragon-battle-medic");
    expect(r.featId).toBe("battle-medicine");
    expect(r.skill?.rank).toBe("master");
  });

  it("«Улучшенный фамильяр» друида требует фамильяра-лешего", () => {
    // У друида черты «Фамильяр» нет вовсе — фамильяра даёт леший.
    expect(req("enhanced-familiar-druid").featId).toBe("leshy-familiar");
  });

  it("«Взрослый звериный спутник» требует спутника — и у следопыта, и у друида", () => {
    expect(req("mature-animal-companion").featId).toBe("animal-companion-ranger");
    expect(req("mature-animal-companion-druid").featId).toBe("animal-companion-druid");
  });

  it("«Улучшенное отбрасывание» требует мастерской Атлетики, а не черты", () => {
    // Классовая черта монаха с требованием по навыку: лестницы уровней у
    // классовых черт нет, поэтому требование записано прямо. Одноимённая
    // черта варвара «Отбрасывание» тут ни при чём — это разные черты.
    const r = req("improved-knockback");
    expect(r.skill).toEqual({ name: "Атлетика", rank: "master" });
    expect(r.featId).toBeUndefined();
  });

  it("классовые цепочки, где названия расходятся", () => {
    // Пары, которые не находились по приставкам: у них разные названия
    // целиком. Собрано запросами `trait:Fighter`, `trait:Ranger`,
    // `trait:Rogue` с чтением строк требований.
    const pairs: Array<[string, string]> = [
      ["graceful-poise", "double-slice"],
      ["dueling-riposte", "dueling-parry-fighter"],
      ["flinging-shove", "aggressive-block"],
      ["shield-of-grace", "shield-warden-fighter"],
      ["monster-warden", "monster-hunter"],
      ["quick-snares", "snare-specialist"],
      ["nimble-roll", "nimble-dodge"],
      ["twin-distraction", "twin-feint"],
      ["furious-focus", "vicious-swing"],
    ];
    for (const [child, parent] of pairs) {
      expect(req(child).featId, child).toBe(parent);
    }
  });

  it("цепочки друида, монаха, чемпиона, барда и волшебника", () => {
    const pairs: Array<[string, string]> = [
      // У друида почти всё завязано на «Дикий облик».
      ["form-control", "wild-shape"],
      ["insect-shape", "wild-shape"],
      ["ferocious-shape", "wild-shape"],
      ["order-magic", "order-explorer"],
      ["advanced-domain", "domain-initiate"],
      ["elemental-fist", "ki-strike"],
      ["crane-flutter", "crane-stance"],
      ["dragon-roar", "dragon-stance"],
      ["imposing-destrier", "loyal-warhorse"],
      ["eclectic-polymath", "esoteric-polymath"],
      ["clever-counterspell", "counterspell-prepared"],
    ];
    for (const [child, parent] of pairs) {
      expect(req(child).featId, child).toBe(parent);
    }
  });

  it("клятвы чемпиона требуют доброй стези — это и есть «tenets of good»", () => {
    for (const id of ["dragonslayer-oath", "fiendsbane-oath", "shining-oath", "smite-evil"]) {
      expect(req(id).choice?.options, id).toEqual([
        "cause-paladin",
        "cause-redeemer",
        "cause-liberator",
      ]);
    }
    // А тирану они недоступны.
    expect(req("shining-oath").choice?.options).not.toContain("cause-tyrant");
  });

  it("спутник друида — от ордена зверя", () => {
    expect(req("animal-companion-druid").choice?.options).toEqual(["order-animal"]);
  });

  it("«Мощная атака» названа по книге, а ремастерное имя видно рядом", () => {
    const feat = getFeatById("vicious-swing");
    expect(feat?.englishName).toBe("Power Attack");
    expect(feat?.remasterName).toBe("Vicious Swing");
  });

  it("«Продвинутая общая подготовка» базовой черты не требует", () => {
    // Проверено по AoN: строки требований у неё нет.
    expect(req("advanced-general-training").featId).toBeUndefined();
  });
});

/*
 * Классовый выбор в требованиях. Собрано по запросам к AoN вида
 * `prerequisite:muse`, поэтому список ровно книжный, а не «по созвучию».
 */
/*
 * Требования по характеристике. Их в книге всего шесть, и найти их получилось
 * одним запросом на каждую характеристику (`prerequisite:Strength` и так
 * далее) — три из шести у нас не проверялись вовсе.
 */
describe("требования по характеристике", () => {
  const req = (id: string) => {
    const feat = getFeatById(id);
    expect(feat, `нет черты ${id}`).toBeTruthy();
    return featRequirement(feat!);
  };

  it("«Быстрое восстановление» требует Телосложения 14", () => {
    expect(req("fast-recovery").ability).toMatchObject({
      name: "constitution",
      value: 14,
    });
  });

  it("«Лёгкий шаг» требует Ловкости 14", () => {
    expect(req("feather-step").ability).toMatchObject({ name: "dexterity", value: 14 });
  });

  it("«Контроль облика» требует Силы 14, а улучшенная версия — восемнадцати", () => {
    expect(req("form-control").ability?.value).toBe(14);
    expect(req("perfect-form-control").ability?.value).toBe(18);
    expect(req("perfect-form-control").featId).toBe("form-control");
  });

  it("«Автоматическое знание» требует «Уверенности»", () => {
    // «Prerequisites expert in a skill with the Recall Knowledge action;
    // Assurance in that skill».
    expect(req("automatic-knowledge").featId).toBe("assurance-skill");
  });

  it("подпись характеристики человеческая", () => {
    expect(req("fast-recovery").ability?.label).toBe("Телосложение");
  });
});

describe("требования по классовому выбору", () => {
  const req = (id: string) => {
    const feat = getFeatById(id);
    expect(feat, `нет черты ${id}`).toBeTruthy();
    return featRequirement(feat!);
  };

  it("черты барда требуют своей музы", () => {
    expect(req("bardic-lore").choice).toMatchObject({
      key: "bard-muse",
      options: ["muse-enigma"],
    });
    expect(req("harmonize").choice?.options).toEqual(["muse-maestro"]);
    expect(req("martial-performance").choice?.options).toEqual(["muse-warrior"]);
  });

  it("варвару нужен инстинкт, плуту ремесло, чемпиону стезя", () => {
    expect(req("dragons-rage-breath").choice?.options).toEqual(["instinct-dragon"]);
    expect(req("brutal-beating").choice?.options).toEqual(["racket-ruffian"]);
    expect(req("vengeful-oath").choice?.options).toEqual(["cause-paladin"]);
  });

  it("«Фамильяр-леший» требует ордена листа — вот почему у друида нет черты «Фамильяр»", () => {
    expect(req("leshy-familiar").choice).toMatchObject({
      key: "druid-order",
      options: ["order-leaf"],
    });
  });

  it("подпись требования человеческая, а не ключами", () => {
    const label = req("bardic-lore").choice?.label ?? "";
    expect(label).toContain("Муза");
    expect(label).not.toContain("muse-");
  });

  it("черты, найденные сверкой, заведены и связаны с выбором", () => {
    /*
     * Шесть из них в наборе отсутствовали вовсе: требование ссылалось на музу
     * или орден, а черты не было. Седьмая, «Песнь силы», нашлась под другим
     * написанием английского названия — поиск по нему её не видел, и это
     * отдельный урок: сверять и по ключу тоже.
     */
    const added: Array<[string, string]> = [
      ["inspire-competence", "muse-maestro"],
      ["inspire-defense", "muse-maestro"],
      ["inspire-heroics", "muse-maestro"],
      ["song-of-strength", "muse-warrior"],
      ["courageous-opportunity", "muse-warrior"],
      ["wild-shape", "order-wild"],
      ["woodland-stride", "order-leaf"],
    ];
    for (const [id, option] of added) {
      const feat = getFeatById(id);
      expect(feat, `нет черты ${id}`).toBeTruthy();
      expect(featRequirement(feat!).choice?.options, id).toEqual([option]);
    }
  });

  it("у черты без такого требования поля нет", () => {
    expect(req("battle-medicine").choice).toBeUndefined();
  });

  it("все ключи и варианты существуют в классовом выборе", () => {
    for (const [featId, need] of Object.entries(FEAT_CHOICE_REQ)) {
      const choice = CLASS_CHOICES.find((c) => c.key === need.key);
      expect(choice, `${featId}: нет выбора ${need.key}`).toBeTruthy();
      for (const option of need.options) {
        expect(
          choice!.options.some((o) => o.id === option),
          `${featId}: нет варианта ${option}`,
        ).toBe(true);
      }
    }
  });

  it("черта с требованием выбора есть в наборе", () => {
    for (const featId of Object.keys(FEAT_CHOICE_REQ)) {
      expect(getFeatById(featId), featId).toBeTruthy();
    }
  });
});

describe("требования по мировоззрению и божеству", () => {
  it("«Власть над нежитью» требует злого мировоззрения", () => {
    const feat = getFeatById("command-undead");
    expect(feat, "черты нет в наборе").toBeTruthy();
    const req = featRequirement(feat!);
    expect(req.alignment?.axis).toBe("evil");
    expect(req.alignment?.label).toContain("злое");
  });

  /*
   * «Prerequisites good or evil deity; master in Religion», Gods & Magic
   * pg. 105 — legacy. Ремастер сделал её чертой второго уровня с экспертной
   * Религией, и однажды мы её туда уже переносили по недосмотру.
   */
  it("«Освящение воды» — черта 7 уровня с мастерской Религией и добрым или злым божеством", () => {
    const feat = getFeatById("sanctify-water");
    expect(feat).toBeTruthy();
    const req = featRequirement(feat!);
    expect(req.level).toBe(7);
    expect(req.skill?.name).toBe("Религия");
    expect(req.skill?.rank).toBe("master");
    expect(req.deity?.sanctity).toEqual(["good", "evil"]);
  });

  /* «Prerequisites harmful font; Command Undead; evil alignment», CRB 125. */
  it("«Улучшенная власть над нежитью» требует повреждающего источника", () => {
    const feat = getFeatById("improved-command-undead");
    expect(feat).toBeTruthy();
    const req = featRequirement(feat!);
    expect(req.alignment?.axis).toBe("evil");
    expect(req.deity?.font).toContain("harm");
    expect(req.featId).toBe("command-undead");
  });

  it("у обычной черты этих требований нет", () => {
    const feat = getFeatById("battle-medicine");
    expect(feat).toBeTruthy();
    const req = featRequirement(feat!);
    expect(req.alignment).toBeUndefined();
    expect(req.deity).toBeUndefined();
  });
});

describe("расовые требования, сверка по AoN", () => {
  const byId = new Map(allRaceFeats.map((f) => [f.id, f]));
  const req = (id: string) => featRequirement(byId.get(id)!);

  it("сверены все тринадцать народов, а не выборка", () => {
    const withReq = allRaceFeats.filter(
      (f) => FEAT_FEAT_REQ[f.id] ?? FEAT_SKILL_REQ[f.id],
    );
    const races = new Set(withReq.map((f) => f.raceName));
    expect(races.size).toBe(13);
    // До сверки требований у расовых черт не было ни одного.
    expect(withReq.length).toBeGreaterThanOrEqual(95);
  });

  it("ступени народов: долголетие, свирепость, суеверие", () => {
    expect(req("universal-longevity-elf").featId).toBe("expert-longevity-elf");
    expect(req("expert-longevity-elf").featId).toBe("ancestral-longevity-elf");
    expect(req("incredible-ferocity").featId).toBe("orc-ferocity");
    expect(req("spell-devourer").featId).toBe("pervasive-superstition");
    expect(req("pervasive-superstition").featId).toBe("orc-superstition");
    expect(req("toppling-dance").featId).toBe("dance-underfoot");
    expect(req("wyrmling-flight").featId).toBe("hatchling-flight");
    expect(req("ten-lives").featId).toBe("evade-doom");
  });

  it("призыв родни просит любую родословную черту", () => {
    // «any aasimar lineage feat»: в legacy родословных черт шесть, и годится
    // любая. У тифлинга список свой — там их тоже шесть.
    const r = req("summon-nephilim-kin-aasimar");
    expect(r.featId).toBeUndefined();
    expect(r.featIds).toEqual([
      "angelkin-aasimar",
      "lawbringer-aasimar",
      "musetouched-aasimar",
      "emberkin-aasimar",
      "idyllkin-aasimar",
      "plumekith-aasimar",
    ]);
    expect(req("summon-nephilim-kin-tiefling").featIds).toHaveLength(6);
  });

  it("магия крови аазимара просит свою родословную, а не любую", () => {
    // Advanced Player's Guide: Angelic Magic — Angelkin, Archon Magic —
    // Lawbringer, Azata Magic — Musetouched. Одной черты «Небесная магия» с
    // выбором из шести заклинаний в legacy не существует: это ремастер.
    expect(req("angelic-magic-aasimar").featId).toBe("angelkin-aasimar");
    expect(req("archon-magic-aasimar").featId).toBe("lawbringer-aasimar");
    expect(req("azata-magic-aasimar").featId).toBe("musetouched-aasimar");
    expect(byId.has("celestial-magic-aasimar")).toBe(false);
  });

  it("аазимар приведён к legacy, а тифлинг остался ремастерным", () => {
    // Раньше два народа держали один и тот же ремастерный набор, и проверка
    // следила, чтобы половины не разъехались. 8 сентября владелец решил
    // привести аазимара к книге, и расхождение стало правилом, а не ошибкой.
    const aasimar = allRaceFeats.filter((f) => f.raceName === "аазимары");
    const ids = new Set(aasimar.map((f) => f.id));

    // Черты тифлинга, которые аазимару в legacy недоступны.
    for (const alien of [
      "grimspawn-aasimar",
      "hellspawn-aasimar",
      "pitborn-aasimar",
      "nimble-hooves-aasimar",
      "skillful-tail-nephilim-aasimar",
      "fiendish-magic-aasimar",
      "slip-sideways-aasimar",
    ]) {
      expect(ids.has(alien), alien).toBe(false);
    }

    // Черты, которых в legacy-книгах нет вовсе.
    for (const remaster of [
      "bestial-manifestation-aasimar",
      "scion-of-many-planes-aasimar",
    ]) {
      expect(ids.has(remaster), remaster).toBe(false);
    }

    // Книжные черты, которых раньше не хватало.
    for (const missing of [
      "emberkin-aasimar",
      "idyllkin-aasimar",
      "plumekith-aasimar",
      "garudas-squall-aasimar",
      "healers-halo-aasimar",
      "tranquil-sanctuary-aasimar",
      "celestial-strikes-aasimar",
      "radiate-glory-aasimar",
    ]) {
      expect(ids.has(missing), missing).toBe(true);
    }

    // Названия — книжные, а не ремастерные.
    const englishOf = (id: string) =>
      aasimar.find((f) => f.id === id)?.englishName;
    expect(englishOf("nephilim-eyes-aasimar")).toBe("Celestial Eyes");
    expect(englishOf("nephilim-lore-aasimar")).toBe("Celestial Lore");
    expect(englishOf("nephilim-resistance-aasimar")).toBe(
      "Celestial Resistance",
    );
    expect(englishOf("divine-wings-aasimar")).toBe("Celestial Wings");
    expect(englishOf("extraplanar-supplication-aasimar")).toBe(
      "Empyreal Blessing",
    );
    expect(englishOf("divine-declaration-aasimar")).toBe("Celestial Word");
    expect(englishOf("celestial-mercy-aasimar")).toBe("Aasimar's Mercy");
    for (const feat of aasimar) {
      expect(feat.englishName, feat.id).not.toContain("Nephilim");
    }
  });

  it("тифлинг приведён к legacy вслед за аазимаром", () => {
    const tiefling = allRaceFeats.filter((f) => f.raceName === "тифлинги");
    const ids = new Set(tiefling.map((f) => f.id));

    // Черты аазимара, которые тифлингу в legacy недоступны.
    for (const alien of [
      "angelkin-tiefling",
      "halo-tiefling",
      "lawbringer-tiefling",
      "musetouched-tiefling",
      "blessed-blood-nephilim-tiefling",
      "celestial-magic-tiefling",
      "celestial-mercy-tiefling",
    ]) {
      expect(ids.has(alien), alien).toBe(false);
    }

    // Ремастерная черта без legacy-версии.
    expect(ids.has("scion-of-many-planes-tiefling")).toBe(false);

    // «Дьявольская магия» ремастера — это три книжные черты со своими
    // родословными.
    expect(ids.has("fiendish-magic-tiefling")).toBe(false);
    expect(req("daemon-magic-tiefling").featId).toBe("grimspawn-tiefling");
    expect(req("demon-magic-tiefling").featId).toBe("pitborn-tiefling");
    expect(req("devil-magic-tiefling").featId).toBe("hellspawn-tiefling");

    // Книжные черты, которых раньше не хватало: три родословные Ancestry
    // Guide и их продолжения, плюс удары, уловка и последняя форма.
    for (const missing of [
      "beastbrood-tiefling",
      "riftmarked-tiefling",
      "shackleborn-tiefling",
      "devil-in-plain-sight-tiefling",
      "devilish-wiles-tiefling",
      "qlippoth-magic-tiefling",
      "rakshasa-magic-tiefling",
      "velstrac-magic-tiefling",
      "fiendish-strikes-tiefling",
      "finest-trick-tiefling",
      "final-form-tiefling",
    ]) {
      expect(ids.has(missing), missing).toBe(true);
    }

    // Названия — книжные, а не ремастерные.
    const englishOf = (id: string) =>
      tiefling.find((f) => f.id === id)?.englishName;
    expect(englishOf("nephilim-eyes-tiefling")).toBe("Fiendish Eyes");
    expect(englishOf("nephilim-lore-tiefling")).toBe("Fiendish Lore");
    expect(englishOf("nephilim-resistance-tiefling")).toBe(
      "Fiendish Resistance",
    );
    expect(englishOf("divine-wings-tiefling")).toBe("Fiendish Wings");
    expect(englishOf("divine-countermeasures-tiefling")).toBe(
      "Light from Darkness",
    );
    expect(englishOf("extraplanar-supplication-tiefling")).toBe(
      "Malicious Bane",
    );
    expect(englishOf("divine-declaration-tiefling")).toBe("Fiendish Word");
    expect(englishOf("eternal-wings-nephilim-tiefling")).toBe(
      "Relentless Wings",
    );
    for (const feat of tiefling) {
      expect(feat.englishName, feat.id).not.toContain("Nephilim");
    }
  });

  it("два народа больше не близнецы: наборы разошлись по книге", () => {
    // Раньше у аазимара и тифлинга лежал один и тот же ремастерный набор с
    // разными суффиксами. Теперь общих идентификаторов (без суффикса) должно
    // быть немного: книга разводит их почти полностью.
    const bare = (name: string) =>
      new Set(
        allRaceFeats
          .filter((f) => f.raceName === name)
          .map((f) => f.id.replace(/-(aasimar|tiefling)$/, "")),
      );
    const a = bare("аазимары");
    const t = bare("тифлинги");
    const общие = [...a].filter((id) => t.has(id));
    // Общими остаются только те записи, чьи идентификаторы исторически
    // совпали; книжные названия у них уже разные.
    expect(общие.length).toBeLessThan(a.size / 2);
  });

  it("навык у расовых черт взят из строки требования, а не из лестницы", () => {
    // Лестница уровней дала бы «Дварфскому усилению» (5) эксперта — совпало,
    // а «Теневому двойнику» (17) легенду — тоже. Но «Ловцу ловушек» (1) она
    // дала бы обучен, а «Мастеру ловушек» (5) — эксперта, и вот тут расхождение
    // видно: «Злые ловушки» 13 уровня требуют эксперта, а не мастера.
    expect(req("vicious-snares").skill).toEqual({
      name: "Изготовление",
      rank: "expert",
    });
    expect(rankForLevel(13)).toBe("master");
    expect(req("shadow-self").skill).toEqual({
      name: "Скрытность",
      rank: "legendary",
    });
    expect(req("grovel").skill).toEqual({ name: "Обман", rank: "trained" });
  });

  it("оружейная линия народа полная: владение, средняя ступень, мастерство", () => {
    // У шести народов из тринадцати была только первая ступень, и «Мастерство
    // орочьего оружия» брать было не из чего. Ступени добавлены по книге.
    const familiarity = allRaceFeats.filter((f) =>
      /Weapon Familiarity$/.test(f.englishName ?? ""),
    );
    expect(familiarity.length).toBe(9);
    for (const base of familiarity) {
      const kin = allRaceFeats.filter((f) => f.raceName === base.raceName);
      const middle = kin.filter(
        (f) => f.level === 5 && FEAT_FEAT_REQ[f.id] === base.id,
      );
      const expertise = kin.filter(
        (f) =>
          f.level === 13 &&
          /Weapon Expertise$/.test(f.englishName ?? "") &&
          FEAT_FEAT_REQ[f.id] === base.id,
      );
      expect(middle.length, `${base.id}: нет средней ступени`).toBe(1);
      expect(expertise.length, `${base.id}: нет мастерства`).toBe(1);
    }
  });

  it("все требования по навыкам ссылаются на существующие черты и навыки", () => {
    const known = new Set(getDefaultSkills({
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10,
    }).map((s) => s.name));
    for (const [id, need] of Object.entries(FEAT_SKILL_REQ)) {
      expect(getFeatById(id) ?? byId.get(id), `нет черты ${id}`).toBeTruthy();
      expect(known.has(need.skill), `${id}: нет навыка ${need.skill}`).toBe(true);
    }
  });
});
