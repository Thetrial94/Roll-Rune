import { describe, it, expect } from "vitest";
import {
  decide,
  locallyChanged,
  parseMarker,
  serializeMarker,
  markerKey,
  conflictKey,
  isSyncKey,
  tooLarge,
  policyFor,
  mergeRows,
  SYNC_KEYS,
  SYNC_LABELS,
  MAX_DOCUMENT_BYTES,
  type LocalState,
  type SyncDocument,
} from "@/lib/sync-core";

function local(patch: Partial<LocalState> = {}): LocalState {
  return {
    value: "{\"a\":1}",
    knownVersion: 3,
    syncedValue: "{\"a\":1}",
    updatedAt: "2026-08-01T10:00:00.000Z",
    ...patch,
  };
}

function remote(patch: Partial<SyncDocument> = {}): SyncDocument {
  return {
    key: "rnr-gm",
    value: "{\"a\":1}",
    version: 3,
    updatedAt: "2026-08-01T10:00:00.000Z",
    ...patch,
  };
}

describe("что делать с документом", () => {
  it("ничего не менялось — ничего не делаем", () => {
    expect(decide(local(), remote())).toEqual({ type: "none" });
  });

  it("менялось только у нас — отправляем", () => {
    expect(decide(local({ value: "{\"a\":2}" }), remote())).toEqual({
      type: "push",
    });
  });

  it("сервер ушёл вперёд, у нас без изменений — забираем", () => {
    const action = decide(local(), remote({ version: 5, value: "{\"a\":9}" }));
    expect(action).toEqual({ type: "pull" });
  });

  it("сервер про документ не знает — отправляем своё", () => {
    expect(decide(local(), null)).toEqual({ type: "push" });
  });

  it("ни там, ни тут ничего нет — тишина", () => {
    expect(decide(local({ value: null, syncedValue: null }), null)).toEqual({
      type: "none",
    });
  });

  it("менялось с обеих сторон — расхождение, побеждает свежее", () => {
    const action = decide(
      local({ value: "{\"a\":2}", updatedAt: "2026-08-02T10:00:00.000Z" }),
      remote({ version: 5, value: "{\"a\":9}", updatedAt: "2026-08-01T10:00:00.000Z" }),
    );
    expect(action).toEqual({ type: "conflict", winner: "local" });
  });

  it("свежее на сервере — побеждает сервер", () => {
    const action = decide(
      local({ value: "{\"a\":2}", updatedAt: "2026-08-01T10:00:00.000Z" }),
      remote({ version: 5, value: "{\"a\":9}", updatedAt: "2026-08-03T10:00:00.000Z" }),
    );
    expect(action).toEqual({ type: "conflict", winner: "remote" });
  });

  it("одинаковое значение на новой версии перезаписывать незачем", () => {
    expect(decide(local(), remote({ version: 5 }))).toEqual({ type: "none" });
  });

  it("изменение видно по расхождению с последним синхронизированным", () => {
    expect(locallyChanged(local())).toBe(false);
    expect(locallyChanged(local({ value: "иное" }))).toBe(true);
  });
});

describe("отметка синхронизации", () => {
  it("слияние сохраняет правку при отстающих часах изменившей стороны", () => {
    const base = JSON.stringify({ hero: { hp: 10, updatedAt: "2030-01-01T00:00:00Z" } });
    const edit = JSON.stringify({ hero: { hp: 5, updatedAt: "2026-01-01T00:00:00Z" } });
    expect(JSON.parse(mergeRows(base, edit, base)).hero.hp).toBe(5);
    expect(JSON.parse(mergeRows(edit, base, base)).hero.hp).toBe(5);
  });

  it("пустая отметка читается как нулевая версия", () => {
    expect(parseMarker(null)).toEqual({ version: 0, value: null });
    expect(parseMarker("не json")).toEqual({ version: 0, value: null });
  });

  it("отметка переживает запись и чтение", () => {
    const marker = { version: 7, value: "{}" };
    expect(parseMarker(serializeMarker(marker))).toEqual(marker);
  });

  it("ключи отметки и расхождения не совпадают с исходным", () => {
    expect(markerKey("rnr-gm")).not.toBe("rnr-gm");
    expect(conflictKey("rnr-gm")).not.toBe(markerKey("rnr-gm"));
  });
});

describe("набор состояний", () => {
  it("синхронизируются только известные ключи", () => {
    expect(isSyncKey("rnr-gm")).toBe(true);
    expect(isSyncKey("pfc-db:выдумка")).toBe(false);
    expect(isSyncKey("что-нибудь ещё")).toBe(false);
  });

  it("записи базы ездят между устройствами", () => {
    // Ключ — имя местной таблицы: обмен берёт её как есть, а на сервере за
    // ним стоят настоящие записи (lib/db-projection.ts).
    for (const key of [
      "pfc-db:characters",
      "pfc-db:inventory",
      "pfc-db:notes",
      "pfc-db:character_history",
      "pfc-db:equipment",
    ]) {
      expect(isSyncKey(key), key).toBe(true);
    }
  });

  it("у каждого состояния есть человеческое название", () => {
    for (const key of SYNC_KEYS) {
      expect(SYNC_LABELS[key]).toBeTruthy();
    }
  });

  it("карты синхронизируются", () => {
    expect(isSyncKey("rnr-maps")).toBe(true);
  });

  it("у карт свои правила: картинки на сервер не уезжают", () => {
    const maps = JSON.stringify({
      maps: [
        {
          id: "m1",
          background: { url: "data:image/png;base64,AAAA", scale: 1 },
          tokens: [
            { id: "t1", name: "Гоблин", avatar: "data:image/png;base64,BBBB" },
            { id: "t2", name: "Страж", avatar: null },
          ],
        },
      ],
    });

    const outgoing = policyFor("rnr-maps").prepare(maps);
    const parsed = JSON.parse(outgoing);
    expect(parsed.maps[0].background).toBeNull();
    expect(parsed.maps[0].tokens[0].avatar).toBeNull();
    // Всё остальное на месте: имена фишек, состав карты.
    expect(parsed.maps[0].tokens[0].name).toBe("Гоблин");
  });

  it("картинки возвращаются из местной копии при получении", () => {
    const local = JSON.stringify({
      maps: [
        {
          id: "m1",
          background: { url: "data:image/png;base64,AAAA", scale: 1 },
          tokens: [{ id: "t1", name: "Гоблин", avatar: "data:image/png;base64,BBBB" }],
        },
      ],
    });
    const remote = JSON.stringify({
      maps: [
        {
          id: "m1",
          name: "Склеп",
          background: null,
          tokens: [{ id: "t1", name: "Гоблин-вожак", avatar: null }],
        },
      ],
    });

    const merged = JSON.parse(policyFor("rnr-maps").merge(remote, local));
    // Пришедшее с сервера главнее: имя карты и фишки взяты оттуда.
    expect(merged.maps[0].name).toBe("Склеп");
    expect(merged.maps[0].tokens[0].name).toBe("Гоблин-вожак");
    // А картинки подставлены из местной копии.
    expect(merged.maps[0].background.url).toContain("data:image");
    expect(merged.maps[0].tokens[0].avatar).toContain("data:image");
  });

  it("без местной копии возвращать нечего, и это не ломает обмен", () => {
    const remote = JSON.stringify({ maps: [{ id: "m1", tokens: [] }] });
    expect(policyFor("rnr-maps").merge(remote, null)).toBe(remote);
    expect(policyFor("rnr-maps").merge(remote, "не json")).toBe(remote);
  });

  it("у остальных состояний правил нет: что записали, то и отправили", () => {
    const value = JSON.stringify({ campaigns: [] });
    expect(policyFor("rnr-gm").prepare(value)).toBe(value);
    expect(policyFor("rnr-gm").merge(value, "старое")).toBe(value);
  });

  it("слишком большое состояние отсекается", () => {
    expect(tooLarge("маленькое")).toBe(false);
    expect(tooLarge("x".repeat(MAX_DOCUMENT_BYTES + 1))).toBe(true);
  });
});

describe("слияние записей", () => {
  const rows = (map: Record<string, { updatedAt?: string; name?: string }>) =>
    JSON.stringify(map);

  it("правки разных вещей не спорят — остаются обе", () => {
    const base = rows({
      a: { name: "Первый", updatedAt: "2026-01-01T00:00:00.000Z" },
      b: { name: "Второй", updatedAt: "2026-01-01T00:00:00.000Z" },
    });
    const local = rows({
      a: { name: "Правил на компьютере", updatedAt: "2026-02-01T00:00:00.000Z" },
      b: { name: "Второй", updatedAt: "2026-01-01T00:00:00.000Z" },
    });
    const remote = rows({
      a: { name: "Первый", updatedAt: "2026-01-01T00:00:00.000Z" },
      b: { name: "Правил на телефоне", updatedAt: "2026-02-02T00:00:00.000Z" },
    });

    const merged = JSON.parse(mergeRows(remote, local, base));
    expect(merged.a.name).toBe("Правил на компьютере");
    expect(merged.b.name).toBe("Правил на телефоне");
  });

  it("одну вещь правили с двух сторон — побеждает свежая", () => {
    const base = rows({ a: { name: "Старое", updatedAt: "2026-01-01T00:00:00.000Z" } });
    const local = rows({ a: { name: "Моё", updatedAt: "2026-02-01T00:00:00.000Z" } });
    const remote = rows({ a: { name: "Чужое", updatedAt: "2026-03-01T00:00:00.000Z" } });
    expect(JSON.parse(mergeRows(remote, local, base)).a.name).toBe("Чужое");
  });

  it("удалённое у одной стороны исчезает у обеих", () => {
    const base = rows({
      a: { name: "Остаётся", updatedAt: "2026-01-01T00:00:00.000Z" },
      b: { name: "Стёрли", updatedAt: "2026-01-01T00:00:00.000Z" },
    });
    const local = rows({ a: { name: "Остаётся", updatedAt: "2026-01-01T00:00:00.000Z" } });
    const remote = base;
    const merged = JSON.parse(mergeRows(remote, local, base));
    expect(Object.keys(merged)).toEqual(["a"]);
  });

  it("заведённое у одной стороны появляется у обеих", () => {
    const base = rows({});
    const local = rows({ a: { name: "Мой новый", updatedAt: "2026-02-01T00:00:00.000Z" } });
    const remote = rows({ b: { name: "Чужой новый", updatedAt: "2026-02-01T00:00:00.000Z" } });
    const merged = JSON.parse(mergeRows(remote, local, base));
    expect(Object.keys(merged).sort()).toEqual(["a", "b"]);
  });

  it("без общего прошлого ничего не теряется: всё считается новым", () => {
    const local = rows({ a: { name: "Моё", updatedAt: "2026-01-01T00:00:00.000Z" } });
    const remote = rows({ b: { name: "Чужое", updatedAt: "2026-01-01T00:00:00.000Z" } });
    expect(Object.keys(JSON.parse(mergeRows(remote, local, null))).sort()).toEqual(["a", "b"]);
  });

  it("мусор не роняет слияние", () => {
    expect(mergeRows("не json", null, null)).toBe("{}");
    expect(mergeRows("[1,2]", "{}", "{}")).toBe("{}");
  });

  it("у записей базы своя политика, у остальных прежняя", () => {
    expect(policyFor("pfc-db:notes").mergesItems).toBe(true);
    expect(policyFor("rnr-gm").mergesItems).toBeUndefined();
  });
});
