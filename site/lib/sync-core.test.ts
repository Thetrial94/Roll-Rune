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
    expect(isSyncKey("pfc-db:characters")).toBe(false);
  });

  it("у каждого состояния есть человеческое название", () => {
    for (const key of SYNC_KEYS) {
      expect(SYNC_LABELS[key]).toBeTruthy();
    }
  });

  it("карты пока не синхронизируются: в них картинки", () => {
    expect(isSyncKey("rnr-maps")).toBe(false);
  });

  it("слишком большое состояние отсекается", () => {
    expect(tooLarge("маленькое")).toBe(false);
    expect(tooLarge("x".repeat(MAX_DOCUMENT_BYTES + 1))).toBe(true);
  });
});
