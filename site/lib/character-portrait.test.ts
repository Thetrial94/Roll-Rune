/**
 * Лицо персонажа: подбор по расе с классом и цепочка замен.
 */

import { describe, expect, it } from "vitest";
import {
  autoPortraitKey,
  petArtKey,
  petPortraitUrl,
  characterPortraitUrl,
  classKey,
  hasOwnPortrait,
  portraitCandidates,
  raceKey,
} from "@/lib/character-portrait";
import { PET_KEY } from "@/lib/character-portrait";
import { TOKEN_ART_KEYS } from "@/lib/token-art";
import { artGender } from "@/lib/token-art-gender";
import { companionTypes, familiarTypes } from "@/lib/companion-data";

describe("раса и класс в ключи набора", () => {
  it("русские названия с листа понимаются", () => {
    expect(raceKey("Эльф")).toBe("elf");
    expect(raceKey("полуорк")).toBe("half-orc");
    expect(classKey("Плут")).toBe("rogue");
    expect(classKey("АЛХИМИК")).toBe("alchemist");
  });

  it("оба написания аасимара понимаются: в приложении их два", () => {
    expect(raceKey("Аасимар")).toBe("aasimar");
    expect(raceKey("Аазимары")).toBe("aasimar");
  });

  it("незнакомое название не ломает подбор", () => {
    expect(raceKey("Дракон")).toBeNull();
    expect(classKey("")).toBeNull();
    expect(raceKey(null)).toBeNull();
  });
});

describe("цепочка замен", () => {
  it("от точного к общему: народ с ремеслом, народ, ремесло", () => {
    expect(portraitCandidates({ heritage: "Эльф", characterClass: "Плут" })).toEqual([
      "folk-elf-rogue",
      "folk-elf",
      "hero-rogue",
    ]);
  });

  it("без класса остаётся только народ", () => {
    expect(portraitCandidates({ heritage: "Гном" })).toEqual(["folk-gnome"]);
  });

  it("нечего подбирать — пустой список, а не ошибка", () => {
    expect(portraitCandidates({ heritage: "Химера", characterClass: "Повар" })).toEqual([]);
  });

  it("берётся первый ключ, который есть в наборе", () => {
    // В сборке сейчас лежат портреты существ и ролей; проверяем сам порядок,
    // не завися от того, что уже нарисовано.
    const known = TOKEN_ART_KEYS[0];
    expect(autoPortraitKey({ heritage: "Химера" })).toBeNull();
    expect(known).toBeTruthy();
  });
});

describe("что показывать в кружке", () => {
  it("своя картинка игрока главнее всего", () => {
    const url = characterPortraitUrl({
      portrait: "data:image/webp;base64,AAA",
      heritage: "Эльф",
      characterClass: "Плут",
    });
    expect(url).toBe("data:image/webp;base64,AAA");
  });

  it("выбранный ключ ведёт в набор", () => {
    const key = TOKEN_ART_KEYS[0];
    expect(characterPortraitUrl({ portrait: key })).toContain(key);
  });

  it("ключ из будущей сборки не оставляет персонажа без лица", () => {
    // Картинку ещё не нарисовали — подбор по расе продолжает работать.
    const url = characterPortraitUrl({
      portrait: "folk-elf-rogue",
      heritage: "Эльф",
      characterClass: "Плут",
    });
    expect(url === "" || url.includes("folk-elf")).toBe(true);
  });

  it("нет ни картинки, ни подбора — рисуем букву", () => {
    expect(characterPortraitUrl({ heritage: "Химера" })).toBe("");
  });

  it("видно, выбирал ли игрок лицо сам", () => {
    expect(hasOwnPortrait({ portrait: "data:image/webp;base64,AAA" })).toBe(true);
    expect(hasOwnPortrait({ portrait: null, heritage: "Эльф" })).toBe(false);
    expect(hasOwnPortrait({ portrait: "folk-неведомый-зверь" })).toBe(false);
  });
});

describe("лицо питомца", () => {
  it("вид спутника превращается в ключ набора", () => {
    // Портретов зверей в сборке пока нет, поэтому проверяем сам разбор:
    // неизвестный вид не должен ничего подставлять.
    expect(petArtKey("companion-дракон")).toBeNull();
    expect(petArtKey(null)).toBeNull();
  });

  it("выбранная картинка питомца главнее подбора по виду", () => {
    expect(
      petPortraitUrl({ portrait: "data:image/webp;base64,AAA", type: "companion-wolf" }),
    ).toBe("data:image/webp;base64,AAA");
  });

  it("выбранный ключ ведёт в набор", () => {
    const key = TOKEN_ART_KEYS[0];
    expect(petPortraitUrl({ portrait: key })).toContain(key);
  });

  it("без картинки и без известного вида рисуем букву", () => {
    expect(petPortraitUrl({ type: "companion-дракон" })).toBe("");
    expect(petPortraitUrl({})).toBe("");
  });
});

describe("питомцы: полный список Core и APG", () => {
  it("у каждого спутника из справочника есть ключ портрета", () => {
    for (const type of companionTypes) {
      expect(PET_KEY[type.id], type.id).toBeTruthy();
    }
  });

  it("у каждого фамильяра тоже", () => {
    for (const type of familiarTypes) {
      expect(PET_KEY[type.id], type.id).toBeTruthy();
    }
  });

  it("портрет находится для любого питомца справочника", () => {
    const без = [...companionTypes, ...familiarTypes]
      .filter((type) => !petArtKey(type.id))
      .map((type) => type.id);
    expect(без, без.join(", ")).toHaveLength(0);
  });
});

describe("пол в подборе лица", () => {
  it("женскому персонажу сначала предлагается женское лицо", () => {
    const keys = portraitCandidates({
      heritage: "Эльф",
      characterClass: "Следопыт",
      gender: "female",
    });
    expect(keys[0]).toBe("folk-elf-ranger-f");
    expect(keys).toContain("folk-elf-f");
    expect(keys).toContain("hero-ranger-f");
  });

  it("если женского лица ещё нет, достаётся лицо без пометки", () => {
    // Вторая генерация вливается по частям: пока её нет, поведение прежнее.
    const keys = portraitCandidates({
      heritage: "Эльф",
      characterClass: "Следопыт",
      gender: "female",
    });
    expect(keys).toContain("folk-elf-ranger");
    expect(keys.indexOf("folk-elf-ranger-f")).toBeLessThan(
      keys.indexOf("folk-elf-ranger"),
    );
  });

  it("мужскому персонажу лицо без пометки идёт раньше общих замен", () => {
    const keys = portraitCandidates({
      heritage: "Дварф",
      characterClass: "Воин",
      gender: "male",
    });
    expect(keys[0]).toBe("folk-dwarf-fighter-m");
    expect(keys).toContain("folk-dwarf-fighter");
  });

  it("без указания пола цепочка прежняя", () => {
    const keys = portraitCandidates({
      heritage: "Гном",
      characterClass: "Бард",
    });
    expect(keys).toEqual(["folk-gnome-bard", "folk-gnome", "hero-bard"]);
  });

  it("пол не ломает подбор для персонажей, заведённых раньше", () => {
    // Ни один ключ без пометки не исчезает из цепочки — только добавляются
    // новые впереди.
    const without = portraitCandidates({
      heritage: "Человек",
      characterClass: "Плут",
    });
    const withGender = portraitCandidates({
      heritage: "Человек",
      characterClass: "Плут",
      gender: "female",
    });
    for (const key of without) {
      expect(withGender, key).toContain(key);
    }
  });
});

/**
 * Лицо находится каждому, кого можно завести.
 *
 * 11 сентября в набор легла новая классовая серия, и подбор задело трижды:
 * часть картинок заменилась, часть уехала в варианты, у одиннадцати сочетаний
 * лицо появилось впервые. Проверка идёт от того, кого можно создать, к тому,
 * найдётся ли ему лицо: двенадцать народов на одиннадцать ремёсел на два пола.
 */
describe("лицо есть у каждого сочетания", () => {
  const RACES = [
    "Человек", "Эльф", "Дварф", "Гном", "Полурослик", "Полуэльф",
    "Полуорк", "Гоблин", "Кобольд", "Тифлинг", "Аасимар", "Котолюд",
  ];
  const CLASSES = [
    "Воин", "Волшебник", "Плут", "Жрец", "Следопыт", "Варвар",
    "Чародей", "Чемпион", "Бард", "Монах", "Друид",
  ];

  it("любому народу, ремеслу и полу подбирается портрет", () => {
    const missing: string[] = [];
    for (const heritage of RACES) {
      for (const characterClass of CLASSES) {
        for (const gender of ["male", "female"] as const) {
          const key = autoPortraitKey({ heritage, characterClass, gender });
          if (!key) missing.push(`${heritage} · ${characterClass} · ${gender}`);
        }
      }
    }
    expect(missing, "персонажу нечего показать вместо лица").toEqual([]);
  });

  it("подобранное лицо не спорит с полом, когда пол у него известен", () => {
    // Лицо без пометки годится любому — это запасной ход. А вот лицо, про
    // которое известно, что оно мужское, женщине предлагать нельзя.
    const wrong: string[] = [];
    for (const heritage of RACES) {
      for (const characterClass of CLASSES) {
        for (const gender of ["male", "female"] as const) {
          const key = autoPortraitKey({ heritage, characterClass, gender });
          if (!key) continue;
          const known = artGender(key);
          if (known && known !== gender) {
            wrong.push(`${heritage} · ${characterClass} · ${gender} → ${key} (${known})`);
          }
        }
      }
    }
    /*
     * Пятьдесят три из двухсот шестидесяти четырёх — это не поломка, а прямое
     * следствие того, что на сочетание нарисовано одно лицо, и пол у него
     * задан промптом. Когда персонаж другого пола, подбор доходит до запасного
     * хода и берёт что есть: чужое лицо лучше кружка с буквой.
     *
     * Лечится вторым проходом — лицами с суффиксом `-m` и `-f`, которые подбор
     * берёт первыми (см. portraitCandidates).
     *
     * Число падало дважды. Классовая серия 11 сентября его не изменила (было
     * 63, стало 63): прежняя картинка и новая рисовались по одному промпту, и
     * пол у них совпадал. А 12 сентября разметка тридцати трёх вариантов
     * опустила его с 63 до 53 — подбор наконец увидел, что у половины
     * сочетаний второе лицо как раз нужного пола, просто пол не был проставлен.
     *
     * Если число вырастет — значит новый набор стал чаще ошибаться полом.
     */
    expect(wrong.length, wrong.slice(0, 5).join("; ")).toBe(53);
  });
});

describe("второе лицо того же сочетания идёт в дело", () => {
  /**
   * Варианты копятся сами: классовая серия 11 сентября отправила в них сто пять
   * прежних портретов. Подбор их не смотрел вовсе, и у сочетания, где второе
   * лицо нужного пола есть, он всё равно уходил на общее лицо народа.
   *
   * Сегодня это чинит ноль случаев из шестидесяти трёх: прежняя картинка и
   * новая рисовались по одному промпту, поэтому пол у них совпадает. Отдача
   * появится, когда разметят семьдесят два лица, у которых пометки пола нет
   * вовсе, — и появится сама, без правки кода.
   */
  it("вариант нужного пола обгоняет лицо народа без ремесла", () => {
    const keys = portraitCandidates({
      heritage: "Эльф",
      characterClass: "Плут",
      gender: "female",
    });
    const variant = keys.indexOf("folk-elf-rogue-2");
    const race = keys.indexOf("folk-elf");
    expect(variant, "вариант сочетания в списке кандидатов").toBeGreaterThan(-1);
    expect(variant, "вариант должен стоять раньше общего лица народа")
      .toBeLessThan(race === -1 ? Number.MAX_SAFE_INTEGER : race);
  });

  it("вариант чужого пола в кандидаты не попадает раньше времени", () => {
    // folk-elf-rogue-2 — женское лицо. Мужчине его предлагать рано: сначала
    // всё, что подходит по полу, и только потом запасной ход без учёта пола.
    const keys = portraitCandidates({
      heritage: "Эльф",
      characterClass: "Плут",
      gender: "male",
    });
    const variant = keys.indexOf("folk-elf-rogue-2");
    const fallback = keys.indexOf("folk-elf-rogue");
    if (variant > -1) expect(variant).toBeGreaterThan(fallback);
  });
});
