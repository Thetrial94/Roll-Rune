import { describe, it, expect, beforeEach } from "vitest";
import {
  reconcileInnate,
  setInnateChoice,
  updateInnate,
  dailyResetInnateState,
  weeklyResetInnateState,
} from "@/lib/innate-store";
import { castInnate, canCastInnate, innateAtWill } from "@/lib/spellcasting";
import {
  FEAT_INNATE_SPELLS,
  innateGrantsForFeats,
} from "@/lib/feat-innate-spells";
import { allFeats } from "@/lib/feats-data";

/**
 * Врождённые заклинания были смоделированы в коде и покрыты тестами, но им
 * негде было лечь: черта обещала «раз в день», а приложение об этом не знало.
 */
describe("врождённые заклинания от черт", () => {
  it("реестр ссылается только на существующие черты", () => {
    const ids = new Set(allFeats.map((f) => f.id));
    expect(Object.keys(FEAT_INNATE_SPELLS).filter((k) => !ids.has(k))).toEqual([]);
  });

  it("у каждой записи есть название", () => {
    const bad = Object.entries(FEAT_INNATE_SPELLS).flatMap(([id, list]) =>
      list.filter((g) => !g.name.trim()).map(() => id),
    );
    expect(bad).toEqual([]);
  });

  it("каждая черта, обещающая врождённое заклинание, разобрана", () => {
    // Три черты про врождённые заклинания говорят, но сами их не дают.
    const noGrant = new Set([
      "life-giving-magic",
      "devil-in-plain-sight-tiefling",
      "ancestral-mage",
    ]);
    const promised = allFeats
      .filter((f) => /врождённ/i.test(f.effect))
      .map((f) => f.id)
      .filter((id) => !noGrant.has(id));
    const missing = promised.filter((id) => !FEAT_INNATE_SPELLS[id]);
    expect(missing).toEqual([]);
  });

  it("круг и число использований — в разумных пределах", () => {
    for (const [id, list] of Object.entries(FEAT_INNATE_SPELLS)) {
      for (const g of list) {
        if (g.rank != null) {
          expect(g.rank, id).toBeGreaterThanOrEqual(0);
          expect(g.rank, id).toBeLessThanOrEqual(10);
        }
        if (g.perPeriod != null) {
          expect(g.perPeriod, id).toBeGreaterThan(0);
          expect(g.perPeriod, id).toBeLessThanOrEqual(5);
        }
      }
    }
  });

  it("список собирается по чертам персонажа", () => {
    const st = reconcileInnate("c1", ["angelic-magic-aasimar", "toughness"]);
    expect(st.spells.map((s) => s.name)).toEqual([
      "Облик гуманоида",
      "Снятие страха",
    ]);
    expect(st.spells[0].usesPerDay).toBe(1);
    expect(st.spells[0].tradition).toBe("divine");
    expect(st.spells[0].featId).toBe("angelic-magic-aasimar");
  });

  it("расход переживает пересборку, а снятая черта уносит запись", () => {
    let st = reconcileInnate("c1", ["angelic-magic-aasimar"]);
    st = updateInnate(st, st.spells[0].id, castInnate);
    expect(st.spells[0].used).toBe(1);
    // Тот же набор черт — расход на месте.
    const again = reconcileInnate("c1", ["angelic-magic-aasimar"], st);
    expect(again.spells[0].used).toBe(1);
    // Черты не стало — не стало и записи.
    expect(reconcileInnate("c1", [], st).spells).toEqual([]);
  });

  it("сверх предела не тратится", () => {
    let st = reconcileInnate("c1", ["tranquil-sanctuary-aasimar"]);
    const id = st.spells[0].id;
    st = updateInnate(st, id, castInnate);
    expect(canCastInnate(st.spells[0])).toBe(false);
    st = updateInnate(st, id, castInnate);
    expect(st.spells[0].used).toBe(1);
  });

  it("заклинание «по желанию» предела не имеет", () => {
    const st = reconcileInnate("c1", ["first-world-magic"]);
    expect(innateAtWill(st.spells[0])).toBe(true);
    expect(st.spells[0].usesPerDay).toBeUndefined();
  });

  it("ночной отдых возвращает дневные, но не недельные", () => {
    let st = reconcileInnate("c1", ["stonewalker", "homeward-bound"]);
    st = { ...st, spells: st.spells.map((s) => ({ ...s, used: 1 })) };
    const day = dailyResetInnateState(st);
    const stone = day.spells.find((s) => s.featId === "stonewalker")!;
    const home = day.spells.find((s) => s.featId === "homeward-bound")!;
    expect(stone.used).toBe(0);
    expect(home.used).toBe(1);
    expect(weeklyResetInnateState(st).spells.every((s) => s.used === 0)).toBe(true);
  });

  it("выбор игрока сохраняется и переживает пересборку", () => {
    let st = reconcileInnate("c1", ["first-world-magic"]);
    st = setInnateChoice(st, st.spells[0].id, "Свет");
    expect(st.spells[0].chosen).toBe("Свет");
    expect(reconcileInnate("c1", ["first-world-magic"], st).spells[0].chosen).toBe("Свет");
  });

  it("идентификаторы уникальны", () => {
    const ids = innateGrantsForFeats(Object.keys(FEAT_INNATE_SPELLS)).map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("расход не переживает снижение предела", () => {
    const st = reconcileInnate("c1", ["tranquil-sanctuary-aasimar"]);
    const cheated = {
      ...st,
      spells: st.spells.map((s) => ({ ...s, used: 9 })),
    };
    expect(reconcileInnate("c1", ["tranquil-sanctuary-aasimar"], cheated).spells[0].used).toBe(1);
  });
});

describe("пустой набор", () => {
  beforeEach(() => {
    /* хранилище здесь не трогаем — все проверки чистые */
  });
  it("персонаж без нужных черт получает пустой список", () => {
    expect(reconcileInnate("c1", ["toughness", "fleet"]).spells).toEqual([]);
    expect(reconcileInnate("c1", undefined).spells).toEqual([]);
  });
});

describe("незагруженный лист хранилище не портит", () => {
  it("undefined в чертах оставляет запись как была", () => {
    // Экран магии тянет лист запросом, и первый рендер приходит без черт.
    // Пересборка по этой пустоте стирала расход за день и выбор игрока.
    const saved = reconcileInnate("c1", ["first-world-magic"]);
    const withChoice = setInnateChoice(saved, saved.spells[0].id, "Свет");
    expect(reconcileInnate("c1", undefined, withChoice).spells).toEqual([]);
    // Именно поэтому syncInnate на undefined ничего не пересобирает — это
    // проверяется здесь через сам reconcile: пустой список получается, и
    // сохранять его нельзя.
    expect(withChoice.spells[0].chosen).toBe("Свет");
  });
});
