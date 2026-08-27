import { describe, expect, it } from "vitest";
import type { EncounterEntry } from "./encounter";
import {
  addMember,
  addNote,
  appendSessionLog,
  awardXp,
  previewXp,
  sessionLogFor,
  shiftPartyLevel,
  xpToNextLevel,
  XP_PER_LEVEL,
  campaignPartyMembers,
  deleteNote,
  filterNotes,
  sortedNotes,
  toggleNotePin,
  updateNote,
  deleteEncounter,
  renameEncounter,
  saveEncounter,
  clampLevel,
  createCampaign,
  deleteCampaign,
  emptyGmState,
  getActiveCampaign,
  normalizeGmState,
  partySize,
  removeMember,
  setActiveCampaign,
  sortedCampaigns,
  suggestedPartyLevel,
  updateCampaign,
  updateMember,
  type GmState,
} from "./gm-store";

function withCampaign(name = "Гробница") {
  const state = createCampaign(emptyGmState(), name, {
    id: "c1",
    now: "2026-01-01T00:00:00.000Z",
  });
  return state;
}

describe("кампании", () => {
  it("создаёт кампанию и делает её активной", () => {
    const state = withCampaign();
    expect(state.campaigns).toHaveLength(1);
    expect(state.campaigns[0].name).toBe("Гробница");
    expect(state.activeCampaignId).toBe("c1");
    expect(getActiveCampaign(state)?.id).toBe("c1");
  });

  it("не создаёт кампанию с пустым названием", () => {
    const state = createCampaign(emptyGmState(), "   ");
    expect(state.campaigns).toHaveLength(0);
  });

  it("вторая кампания не перехватывает активность", () => {
    let state = withCampaign();
    state = createCampaign(state, "Вторая", { id: "c2" });
    expect(state.activeCampaignId).toBe("c1");
    state = setActiveCampaign(state, "c2");
    expect(getActiveCampaign(state)?.name).toBe("Вторая");
  });

  it("не переключается на несуществующую кампанию", () => {
    const state = setActiveCampaign(withCampaign(), "нет-такой");
    expect(state.activeCampaignId).toBe("c1");
  });

  it("переименование не принимает пустую строку", () => {
    let state = withCampaign();
    state = updateCampaign(state, "c1", { name: "   " });
    expect(state.campaigns[0].name).toBe("Гробница");
    state = updateCampaign(state, "c1", { name: "  Новое имя  " });
    expect(state.campaigns[0].name).toBe("Новое имя");
  });

  it("уровень партии зажимается в 1..20", () => {
    let state = withCampaign();
    state = updateCampaign(state, "c1", { partyLevel: 99 });
    expect(state.campaigns[0].partyLevel).toBe(20);
    state = updateCampaign(state, "c1", { partyLevel: -3 });
    expect(state.campaigns[0].partyLevel).toBe(1);
  });

  it("удаление активной кампании переносит активность на другую", () => {
    let state = withCampaign();
    state = createCampaign(state, "Вторая", { id: "c2" });
    state = deleteCampaign(state, "c1");
    expect(state.campaigns).toHaveLength(1);
    expect(state.activeCampaignId).toBe("c2");
  });

  it("удаление последней кампании оставляет активной пустоту", () => {
    const state = deleteCampaign(withCampaign(), "c1");
    expect(state.campaigns).toHaveLength(0);
    expect(state.activeCampaignId).toBeNull();
  });

  it("архивные кампании уходят в конец списка", () => {
    let state = withCampaign();
    state = createCampaign(state, "Вторая", {
      id: "c2",
      now: "2026-02-01T00:00:00.000Z",
    });
    state = updateCampaign(state, "c2", { archived: true }, "2026-02-02T00:00:00.000Z");
    const order = sortedCampaigns(state).map((c) => c.id);
    expect(order).toEqual(["c1", "c2"]);
  });
});

describe("состав группы", () => {
  it("добавляет участника и считает размер партии", () => {
    let state = withCampaign();
    state = addMember(state, "c1", { playerName: "Аня", level: 3 }, { id: "m1" });
    expect(partySize(state.campaigns[0])).toBe(1);
    expect(state.campaigns[0].members[0].playerName).toBe("Аня");
    expect(state.campaigns[0].members[0].level).toBe(3);
  });

  it("уровень участника зажимается", () => {
    const state = addMember(withCampaign(), "c1", { level: 50 }, { id: "m1" });
    expect(state.campaigns[0].members[0].level).toBe(20);
  });

  it("правит и удаляет участника", () => {
    let state = addMember(withCampaign(), "c1", { playerName: "Аня" }, { id: "m1" });
    state = updateMember(state, "c1", "m1", { characterName: "Мираэль", level: 5 });
    expect(state.campaigns[0].members[0].characterName).toBe("Мираэль");
    expect(state.campaigns[0].members[0].level).toBe(5);
    state = removeMember(state, "c1", "m1");
    expect(state.campaigns[0].members).toHaveLength(0);
  });

  it("подсказывает уровень партии по среднему", () => {
    let state = withCampaign();
    state = addMember(state, "c1", { level: 3 }, { id: "m1" });
    state = addMember(state, "c1", { level: 4 }, { id: "m2" });
    state = addMember(state, "c1", { level: 5 }, { id: "m3" });
    expect(suggestedPartyLevel(state.campaigns[0])).toBe(4);
  });

  it("без участников подсказки нет", () => {
    expect(suggestedPartyLevel(withCampaign().campaigns[0])).toBeNull();
  });
});

describe("чтение сохранённого состояния", () => {
  it("мусор превращается в пустое состояние", () => {
    expect(normalizeGmState(null)).toEqual(emptyGmState());
    expect(normalizeGmState("строка")).toEqual(emptyGmState());
    expect(normalizeGmState({ campaigns: "не массив" })).toEqual(emptyGmState());
  });

  it("восстанавливает недостающие поля", () => {
    const restored = normalizeGmState({
      campaigns: [{ id: "c1", members: [{ id: "m1", level: 77 }] }],
      activeCampaignId: "нет-такой",
    });
    const campaign = restored.campaigns[0];
    expect(campaign.name).toBe("Без названия");
    expect(campaign.partyLevel).toBe(1);
    expect(campaign.members[0].level).toBe(20);
    // Активной становится первая неархивная кампания.
    expect(restored.activeCampaignId).toBe("c1");
  });

  it("сохраняет корректное состояние без изменений", () => {
    const state: GmState = createCampaign(emptyGmState(), "Тест", {
      id: "c1",
      now: "2026-03-01T00:00:00.000Z",
    });
    expect(normalizeGmState(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
});

describe("вспомогательное", () => {
  it("clampLevel обрабатывает нечисла", () => {
    expect(clampLevel(Number.NaN)).toBe(1);
    expect(clampLevel(7.6)).toBe(8);
  });
});

/* ------------------------------------------------------------------ */
/* Заготовленные бои                                                   */
/* ------------------------------------------------------------------ */

const goblin: EncounterEntry = {
  kind: "creature",
  creature: { id: "goblin", name: "Гоблин", level: -1, traits: [] },
  adjustment: "NONE",
  count: 3,
};

function encounterPayload(name = "Засада у моста") {
  return {
    name,
    entries: [goblin],
    partyLevel: 3,
    partySize: 4,
    difficulty: "moderate" as const,
    totalXp: 60,
  };
}

describe("заготовленные бои", () => {
  it("сохраняет бой в кампанию", () => {
    const state = saveEncounter(withCampaign(), "c1", encounterPayload(), {
      id: "e1",
    });
    const saved = state.campaigns[0].encounters;
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toBe("Засада у моста");
    expect(saved[0].entries).toHaveLength(1);
    expect(saved[0].totalXp).toBe(60);
  });

  it("свежие заготовки идут первыми", () => {
    let state = saveEncounter(withCampaign(), "c1", encounterPayload("Первый"), {
      id: "e1",
    });
    state = saveEncounter(state, "c1", encounterPayload("Второй"), { id: "e2" });
    expect(state.campaigns[0].encounters.map((e) => e.name)).toEqual([
      "Второй",
      "Первый",
    ]);
  });

  it("без названия подставляет заглушку", () => {
    const state = saveEncounter(
      withCampaign(),
      "c1",
      { ...encounterPayload(), name: "   " },
      { id: "e1" }
    );
    expect(state.campaigns[0].encounters[0].name).toBe("Без названия");
  });

  it("переименовывает и не принимает пустое имя", () => {
    let state = saveEncounter(withCampaign(), "c1", encounterPayload(), {
      id: "e1",
    });
    state = renameEncounter(state, "c1", "e1", "  Новое  ");
    expect(state.campaigns[0].encounters[0].name).toBe("Новое");
    state = renameEncounter(state, "c1", "e1", "   ");
    expect(state.campaigns[0].encounters[0].name).toBe("Новое");
  });

  it("удаляет заготовку", () => {
    let state = saveEncounter(withCampaign(), "c1", encounterPayload(), {
      id: "e1",
    });
    state = deleteEncounter(state, "c1", "e1");
    expect(state.campaigns[0].encounters).toHaveLength(0);
  });

  it("заготовки переживают чтение из хранилища", () => {
    const state = saveEncounter(withCampaign(), "c1", encounterPayload(), {
      id: "e1",
    });
    const restored = normalizeGmState(JSON.parse(JSON.stringify(state)));
    expect(restored.campaigns[0].encounters[0].name).toBe("Засада у моста");
    expect(restored.campaigns[0].encounters[0].entries).toHaveLength(1);
  });

  it("битые заготовки отбрасываются при чтении", () => {
    const restored = normalizeGmState({
      campaigns: [
        { id: "c1", encounters: [{ id: "e1" }, { id: "e2", entries: [] }] },
      ],
    });
    expect(restored.campaigns[0].encounters).toHaveLength(1);
    expect(restored.campaigns[0].encounters[0].id).toBe("e2");
  });
});

describe("состав для трекера", () => {
  it("берёт имя персонажа, а при его отсутствии — игрока", () => {
    let state = addMember(
      withCampaign(),
      "c1",
      { playerName: "Аня", characterName: "Мираэль" },
      { id: "m1" }
    );
    state = addMember(state, "c1", { playerName: "Борис" }, { id: "m2" });
    state = addMember(state, "c1", {}, { id: "m3" });
    expect(campaignPartyMembers(state.campaigns[0]).map((m) => m.name)).toEqual([
      "Мираэль",
      "Борис",
      "Игрок 3",
    ]);
  });
});

/* ------------------------------------------------------------------ */
/* Записи по кампании                                                  */
/* ------------------------------------------------------------------ */

describe("записи по кампании", () => {
  it("добавляет запись со значениями по умолчанию", () => {
    const state = addNote(withCampaign(), "c1", { title: "Староста Гарен" }, {
      id: "n1",
    });
    const note = state.campaigns[0].notes[0];
    expect(note.title).toBe("Староста Гарен");
    expect(note.kind).toBe("plot");
    expect(note.pinned).toBe(false);
  });

  it("свежие записи идут первыми", () => {
    let state = addNote(withCampaign(), "c1", { title: "Первая" }, { id: "n1" });
    state = addNote(state, "c1", { title: "Вторая" }, { id: "n2" });
    expect(state.campaigns[0].notes.map((n) => n.title)).toEqual([
      "Вторая",
      "Первая",
    ]);
  });

  it("правит и удаляет запись", () => {
    let state = addNote(withCampaign(), "c1", { title: "Черновик" }, { id: "n1" });
    state = updateNote(state, "c1", "n1", { body: "Живёт у моста", kind: "npc" });
    expect(state.campaigns[0].notes[0].body).toBe("Живёт у моста");
    expect(state.campaigns[0].notes[0].kind).toBe("npc");
    state = deleteNote(state, "c1", "n1");
    expect(state.campaigns[0].notes).toHaveLength(0);
  });

  it("закрепление переключается и поднимает запись вверх", () => {
    let state = addNote(withCampaign(), "c1", { title: "Старая" }, {
      id: "n1",
      now: "2026-01-01T00:00:00.000Z",
    });
    state = addNote(state, "c1", { title: "Новая" }, {
      id: "n2",
      now: "2026-02-01T00:00:00.000Z",
    });
    expect(sortedNotes(state.campaigns[0]).map((n) => n.title)).toEqual([
      "Новая",
      "Старая",
    ]);

    state = toggleNotePin(state, "c1", "n1", "2026-01-02T00:00:00.000Z");
    expect(state.campaigns[0].notes.find((n) => n.id === "n1")?.pinned).toBe(true);
    expect(sortedNotes(state.campaigns[0]).map((n) => n.title)).toEqual([
      "Старая",
      "Новая",
    ]);

    state = toggleNotePin(state, "c1", "n1", "2026-01-03T00:00:00.000Z");
    expect(state.campaigns[0].notes.find((n) => n.id === "n1")?.pinned).toBe(false);
  });

  it("закрепление несуществующей записи ничего не ломает", () => {
    const state = withCampaign();
    expect(toggleNotePin(state, "c1", "нет-такой")).toBe(state);
  });

  it("фильтрует по виду и по тексту", () => {
    let state = withCampaign();
    state = addNote(state, "c1", { title: "Гарен", body: "Староста", kind: "npc" }, { id: "n1" });
    state = addNote(state, "c1", { title: "Мост", body: "Развалины", kind: "location" }, { id: "n2" });
    state = addNote(state, "c1", { title: "Сессия 1", body: "Дошли до моста", kind: "session" }, { id: "n3" });

    const all = sortedNotes(state.campaigns[0]);
    expect(filterNotes(all, { kind: "npc" }).map((n) => n.id)).toEqual(["n1"]);
    expect(filterNotes(all, { query: "мост" }).map((n) => n.id).sort()).toEqual([
      "n2",
      "n3",
    ]);
    expect(filterNotes(all, { kind: "session", query: "мост" }).map((n) => n.id)).toEqual(["n3"]);
    expect(filterNotes(all, {})).toHaveLength(3);
  });

  it("записи переживают чтение из хранилища, битый вид чинится", () => {
    const restored = normalizeGmState({
      campaigns: [
        {
          id: "c1",
          notes: [
            { id: "n1", title: "Гарен", kind: "npc" },
            { id: "n2", title: "Мусор", kind: "неизвестный-вид" },
          ],
        },
      ],
    });
    const notes = restored.campaigns[0].notes;
    expect(notes).toHaveLength(2);
    expect(notes[0].kind).toBe("npc");
    expect(notes[1].kind).toBe("plot");
  });
});

describe("журнал сессии", () => {
  const day = "2026-05-01";
  const at = (time: string) => `${day}T${time}:00.000Z`;

  it("создаёт запись за день при первой строке", () => {
    const state = appendSessionLog(withCampaign(), "c1", "Вошли в склеп", {
      now: at("18:00"),
      id: "s1",
    });
    const note = sessionLogFor(state.campaigns[0], day);
    expect(note?.title).toBe(`Сессия от ${day}`);
    expect(note?.kind).toBe("session");
    expect(note?.body).toBe("Вошли в склеп");
  });

  it("дописывает строки в ту же запись", () => {
    let state = appendSessionLog(withCampaign(), "c1", "Вошли в склеп", {
      now: at("18:00"),
      id: "s1",
    });
    state = appendSessionLog(state, "c1", "Нашли рычаг", { now: at("18:20") });
    const note = sessionLogFor(state.campaigns[0], day);
    expect(state.campaigns[0].notes).toHaveLength(1);
    expect(note?.body).toBe("Вошли в склеп\nНашли рычаг");
  });

  it("помечает строку раундом, когда он передан", () => {
    const state = appendSessionLog(withCampaign(), "c1", "Гоблин сбежал", {
      now: at("19:00"),
      id: "s1",
      round: 3,
    });
    expect(sessionLogFor(state.campaigns[0], day)?.body).toBe(
      "Раунд 3: Гоблин сбежал"
    );
  });

  it("новый день — новая запись", () => {
    let state = appendSessionLog(withCampaign(), "c1", "Первая игра", {
      now: at("18:00"),
      id: "s1",
    });
    state = appendSessionLog(state, "c1", "Вторая игра", {
      now: "2026-05-08T18:00:00.000Z",
      id: "s2",
    });
    expect(state.campaigns[0].notes).toHaveLength(2);
    expect(sessionLogFor(state.campaigns[0], "2026-05-08")?.body).toBe(
      "Вторая игра"
    );
  });

  it("пустая строка ничего не пишет", () => {
    const state = withCampaign();
    expect(appendSessionLog(state, "c1", "   ")).toBe(state);
  });

  it("несуществующая кампания игнорируется", () => {
    const state = withCampaign();
    expect(appendSessionLog(state, "нет-такой", "Текст")).toBe(state);
  });

  it("без записи за день sessionLogFor возвращает null", () => {
    expect(sessionLogFor(withCampaign().campaigns[0], day)).toBeNull();
  });
});

describe("опыт и рост партии", () => {
  it("копит опыт, не поднимая уровень раньше времени", () => {
    const state = awardXp(withCampaign(), "c1", 400);
    expect(state.campaigns[0].xp).toBe(400);
    expect(state.campaigns[0].partyLevel).toBe(1);
    expect(xpToNextLevel(state.campaigns[0])).toBe(600);
  });

  it("тысяча опыта поднимает уровень", () => {
    let state = awardXp(withCampaign(), "c1", 600);
    state = awardXp(state, "c1", 400);
    expect(state.campaigns[0].partyLevel).toBe(2);
    expect(state.campaigns[0].xp).toBe(0);
  });

  it("большая награда поднимает несколько уровней разом", () => {
    const state = awardXp(withCampaign(), "c1", 2500);
    expect(state.campaigns[0].partyLevel).toBe(3);
    expect(state.campaigns[0].xp).toBe(500);
  });

  it("уровни участников растут вместе с партией", () => {
    let state = addMember(withCampaign(), "c1", { level: 1 }, { id: "m1" });
    state = addMember(state, "c1", { level: 2 }, { id: "m2" });
    state = awardXp(state, "c1", XP_PER_LEVEL);
    expect(state.campaigns[0].members.map((m) => m.level)).toEqual([2, 3]);
  });

  it("без набранного уровня участники не трогаются", () => {
    let state = addMember(withCampaign(), "c1", { level: 4 }, { id: "m1" });
    state = awardXp(state, "c1", 100);
    expect(state.campaigns[0].members[0].level).toBe(4);
  });

  it("на двадцатом уровне рост останавливается", () => {
    let state = updateCampaign(withCampaign(), "c1", { partyLevel: 20 });
    state = awardXp(state, "c1", 5000);
    expect(state.campaigns[0].partyLevel).toBe(20);
    expect(state.campaigns[0].xp).toBeLessThan(XP_PER_LEVEL);
    expect(xpToNextLevel(state.campaigns[0])).toBe(0);
  });

  it("предпросмотр ничего не меняет", () => {
    const state = withCampaign();
    const preview = previewXp(state.campaigns[0], 1200);
    expect(preview).toEqual({ xp: 200, levelsGained: 1, partyLevel: 2 });
    expect(state.campaigns[0].xp).toBe(0);
    expect(state.campaigns[0].partyLevel).toBe(1);
  });

  it("отрицательная и дробная награда обрабатываются", () => {
    let state = awardXp(withCampaign(), "c1", -500);
    expect(state.campaigns[0].xp).toBe(0);
    state = awardXp(state, "c1", 60.4);
    expect(state.campaigns[0].xp).toBe(60);
  });

  it("несуществующая кампания игнорируется", () => {
    const state = withCampaign();
    expect(awardXp(state, "нет-такой", 100)).toBe(state);
  });

  it("опыт восстанавливается из хранилища и чинится при мусоре", () => {
    const restored = normalizeGmState({
      campaigns: [{ id: "c1", xp: 99999 }, { id: "c2", xp: -5 }],
    });
    expect(restored.campaigns[0].xp).toBe(XP_PER_LEVEL - 1);
    expect(restored.campaigns[1].xp).toBe(0);
  });
});

describe("режим вех", () => {
  function milestoneCampaign() {
    let state = updateCampaign(withCampaign(), "c1", { progression: "milestone" });
    state = addMember(state, "c1", { level: 3 }, { id: "m1" });
    state = addMember(state, "c1", { level: 3 }, { id: "m2" });
    return updateCampaign(state, "c1", { partyLevel: 3 });
  }

  it("по умолчанию кампания растёт по опыту", () => {
    expect(withCampaign().campaigns[0].progression).toBe("xp");
  });

  it("в режиме вех опыт не начисляется", () => {
    const state = awardXp(milestoneCampaign(), "c1", 900);
    expect(state.campaigns[0].xp).toBe(0);
    expect(state.campaigns[0].partyLevel).toBe(3);
  });

  it("ручное повышение поднимает партию и участников", () => {
    const state = shiftPartyLevel(milestoneCampaign(), "c1", 1);
    expect(state.campaigns[0].partyLevel).toBe(4);
    expect(state.campaigns[0].members.map((m) => m.level)).toEqual([4, 4]);
  });

  it("понижение работает так же", () => {
    const state = shiftPartyLevel(milestoneCampaign(), "c1", -1);
    expect(state.campaigns[0].partyLevel).toBe(2);
    expect(state.campaigns[0].members.map((m) => m.level)).toEqual([2, 2]);
  });

  it("повышение обнуляет накопленный опыт", () => {
    let state = awardXp(withCampaign(), "c1", 300);
    state = shiftPartyLevel(state, "c1", 1);
    expect(state.campaigns[0].xp).toBe(0);
  });

  it("за границы 1..20 не выходит", () => {
    let state = shiftPartyLevel(milestoneCampaign(), "c1", -10);
    expect(state.campaigns[0].partyLevel).toBe(1);
    state = shiftPartyLevel(state, "c1", 50);
    expect(state.campaigns[0].partyLevel).toBe(20);
    // Упёрлись в потолок — состояние не меняется.
    expect(shiftPartyLevel(state, "c1", 5)).toBe(state);
  });

  it("нулевой сдвиг и чужая кампания игнорируются", () => {
    const state = milestoneCampaign();
    expect(shiftPartyLevel(state, "c1", 0)).toBe(state);
    expect(shiftPartyLevel(state, "нет-такой", 1)).toBe(state);
  });

  it("способ роста читается из хранилища, мусор считается опытом", () => {
    const restored = normalizeGmState({
      campaigns: [
        { id: "c1", progression: "milestone" },
        { id: "c2", progression: "чепуха" },
        { id: "c3" },
      ],
    });
    expect(restored.campaigns.map((c) => c.progression)).toEqual([
      "milestone",
      "xp",
      "xp",
    ]);
  });
});
