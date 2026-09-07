import { describe, expect, it } from "vitest";
import {
  INNOVATION_MODIFICATIONS,
  INNOVATION_OF_CHOICE,
  modificationsFor,
  type InnovationKind,
  type ModificationTier,
} from "@/lib/inventor-innovations";
import {
  allClassChoices,
  choicesForFeatures,
  describeChoice,
} from "@/lib/class-choices";
import { classFeaturesByClass } from "@/lib/feats-data";

/**
 * Числа взяты со страниц инноваций AoN в legacy-режиме. Проверяется именно
 * состав: список, потерявший половину вариантов, выглядит рабочим, и заметить
 * пропажу иначе нельзя.
 */
const EXPECTED: Record<InnovationKind, Record<ModificationTier, number>> = {
  armor: { initial: 7, breakthrough: 8, revolutionary: 7 },
  weapon: { initial: 10, breakthrough: 7, revolutionary: 8 },
  construct: { initial: 7, breakthrough: 6, revolutionary: 5 },
};

describe("модификации инновации", () => {
  it("состав совпадает с книгой", () => {
    for (const [kind, tiers] of Object.entries(EXPECTED)) {
      for (const [tier, count] of Object.entries(tiers)) {
        expect(
          modificationsFor(kind as InnovationKind, tier as ModificationTier)
            .length,
          `${kind}/${tier}`,
        ).toBe(count);
      }
    }
    expect(INNOVATION_MODIFICATIONS.length).toBe(65);
  });

  it("у каждой есть русское и английское название и текст", () => {
    for (const mod of INNOVATION_MODIFICATIONS) {
      expect(mod.name.trim(), mod.id).toBeTruthy();
      expect(mod.english.trim(), mod.id).toBeTruthy();
      expect(mod.effect.trim().length, mod.id).toBeGreaterThan(20);
    }
  });

  it("идентификаторы уникальны", () => {
    const ids = INNOVATION_MODIFICATIONS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("«Ёмкость для рун» есть и у оружия, и у брони — это разные записи", () => {
    // Одинаковое имя в книге; общий ключ склеил бы их в один вариант, и
    // оружейник получил бы броневую руну.
    const both = INNOVATION_MODIFICATIONS.filter(
      (m) => m.english === "Rune Capacity",
    );
    expect(both).toHaveLength(2);
    expect(new Set(both.map((m) => m.kind))).toEqual(new Set(["armor", "weapon"]));
  });
});

describe("выбор модификации в мастере повышения", () => {
  const featureNamed = (name: string) =>
    classFeaturesByClass["изобретатель"].filter((f) => f.name === name);

  it("особенности, которые обещают модификацию, существуют", () => {
    for (const name of [
      "Инновация (Innovation)",
      "Прорывная инновация (Breakthrough Innovation)",
      "Революционная инновация (Revolutionary Innovation)",
    ]) {
      expect(featureNamed(name), name).toHaveLength(1);
    }
  });

  it("без выбранной инновации выбирать нечего", () => {
    const choices = choicesForFeatures(
      "изобретатель",
      featureNamed("Инновация (Innovation)"),
      {},
    );
    const mod = choices.find((c) => c.key === "inventor-modification");
    expect(mod).toBeTruthy();
    expect(mod!.options).toHaveLength(0);
  });

  it("особенность несёт оба выбора: инновацию и модификацию к ней", () => {
    const choices = choicesForFeatures(
      "изобретатель",
      featureNamed("Инновация (Innovation)"),
      {},
    );
    expect(choices.map((c) => c.key)).toEqual([
      "inventor-innovation",
      "inventor-armor-form",
      "inventor-modification",
    ]);
  });

  it("после выбора инновации предлагаются только её модификации", () => {
    for (const [choiceId, kind] of Object.entries(INNOVATION_OF_CHOICE)) {
      // Броне нужна ещё и форма: без неё модификации, привязанные к костюму,
      // законно скрыты, и список окажется короче книжного.
      const chosen: Record<string, string> = { "inventor-innovation": choiceId };
      if (kind === "armor") chosen["inventor-armor-form"] = "power";
      const choices = choicesForFeatures(
        "изобретатель",
        featureNamed("Инновация (Innovation)"),
        chosen,
      );
      const mod = choices.find((c) => c.key === "inventor-modification")!;
      const ждём =
        kind === "armor"
          ? modificationsFor("armor", "initial").filter(
              (m) => !m.requiresForm || m.requiresForm === "power",
            ).length
          : EXPECTED[kind].initial;
      expect(mod.options.length, choiceId).toBe(ждём);
      for (const option of mod.options) {
        const source = INNOVATION_MODIFICATIONS.find((m) => m.id === option.id);
        expect(source?.kind, `${choiceId}: ${option.id}`).toBe(kind);
        expect(source?.tier, `${choiceId}: ${option.id}`).toBe("initial");
      }
    }
  });

  it("ступени привязаны к своим особенностям", () => {
    const pairs: [string, string, ModificationTier][] = [
      [
        "Прорывная инновация (Breakthrough Innovation)",
        "inventor-modification-breakthrough",
        "breakthrough",
      ],
      [
        "Революционная инновация (Revolutionary Innovation)",
        "inventor-modification-revolutionary",
        "revolutionary",
      ],
    ];
    for (const [feature, key, tier] of pairs) {
      const choices = choicesForFeatures("изобретатель", featureNamed(feature), {
        "inventor-innovation": "innovation-construct",
      });
      const mod = choices.find((c) => c.key === key)!;
      expect(mod.options.length, key).toBe(EXPECTED.construct[tier]);
    }
  });

  it("форма брони спрашивается только у брони", () => {
    const armor = choicesForFeatures(
      "изобретатель",
      featureNamed("Инновация (Innovation)"),
      { "inventor-innovation": "innovation-armor" },
    ).find((c) => c.key === "inventor-armor-form")!;
    expect(armor.options.map((o) => o.id)).toEqual(["power", "subterfuge"]);

    const weapon = choicesForFeatures(
      "изобретатель",
      featureNamed("Инновация (Innovation)"),
      { "inventor-innovation": "innovation-weapon" },
    ).find((c) => c.key === "inventor-armor-form")!;
    expect(weapon.options).toHaveLength(0);
  });

  it("модификации костюма отсеиваются по форме, а не объясняются словами", () => {
    const modsFor = (form?: string) => {
      const chosen: Record<string, string> = {
        "inventor-innovation": "innovation-armor",
      };
      if (form) chosen["inventor-armor-form"] = form;
      return choicesForFeatures(
        "изобретатель",
        featureNamed("Инновация (Innovation)"),
        chosen,
      ).find((c) => c.key === "inventor-modification")!;
    };
    // «Мускульный экзоскелет» — модификация силового костюма.
    expect(
      modsFor("power").options.some((o) => o.id === "mod-muscular-exoskeleton"),
    ).toBe(true);
    expect(
      modsFor("subterfuge").options.some(
        (o) => o.id === "mod-muscular-exoskeleton",
      ),
    ).toBe(false);
    // Пока форма не выбрана, привязанных к ней модификаций не предлагают.
    expect(
      modsFor().options.some((o) => o.id === "mod-muscular-exoskeleton"),
    ).toBe(false);
  });

  it("выбранная модификация читается обратно — она видна на листе", () => {
    const found = describeChoice("inventor-modification", "mod-sensory-array");
    expect(found?.option.name).toBe("Сенсорный массив");
    expect(found?.choice.title).toBe("Начальная модификация");
  });

  it("ключи выборов не повторяются", () => {
    const keys = allClassChoices().map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
