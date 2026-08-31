/**
 * Персонажи как состояние обмена: сборка, раскладка, отпечаток.
 *
 * Проверяем на настоящем хранилище — на сервере без переменных окружения
 * lib/db.ts держит записи в памяти процесса, и этого достаточно.
 */

import { describe, expect, it, beforeEach } from "vitest";
import {
  CHARACTERS_KEY,
  applyCharacters,
  fingerprint,
  packRows,
  parseRows,
  projectCharacters,
} from "@/lib/db-projection";
import { SYNC_KEYS } from "@/lib/sync-core";

function character(id: string, name: string, updatedAt: string) {
  return { id, name, updatedAt, playerName: "", level: 1 };
}

describe("персонажи в обмене", () => {
  beforeEach(async () => {
    // Чистим за собой: раскладка пустого состояния удаляет всё своё.
    await applyCharacters("u1", "{}");
    await applyCharacters("u2", "{}");
  });

  it("ключ есть в списке обмена", () => {
    expect(SYNC_KEYS).toContain(CHARACTERS_KEY);
  });

  it("разбор терпит мусор", () => {
    expect(parseRows("не json")).toEqual([]);
    expect(parseRows("[1,2]")).toEqual([]);
    expect(parseRows('{"a": {"нет": "ключа"}}')).toEqual([]);
    expect(parseRows('{"a": {"id": "a"}}')).toHaveLength(1);
  });

  it("сборка и раскладка ходят туда и обратно", async () => {
    const value = packRows([character("c1", "Гром", "2026-01-01T00:00:00.000Z")]);
    await applyCharacters("u1", value);
    const projected = await projectCharacters("u1");
    const rows = parseRows(projected.value);
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe("Гром");
    expect(rows[0].userId).toBe("u1");
  });

  it("владелец переставляется на того, кто пришёл", async () => {
    const value = packRows([
      { ...character("c1", "Гром", "2026-01-01T00:00:00.000Z"), userId: "чужой" },
    ]);
    await applyCharacters("u1", value);
    const rows = parseRows((await projectCharacters("u1")).value);
    expect(rows[0].userId).toBe("u1");
  });

  it("чужие персонажи не видны и не стираются", async () => {
    await applyCharacters("u1", packRows([character("c1", "Мой", "2026-01-01T00:00:00.000Z")]));
    await applyCharacters("u2", packRows([character("c2", "Чужой", "2026-01-01T00:00:00.000Z")]));

    const mine = parseRows((await projectCharacters("u1")).value);
    expect(mine.map((r) => r.id)).toEqual(["c1"]);

    // Раскладка своего состояния не трогает чужие записи.
    await applyCharacters("u1", packRows([character("c1", "Мой", "2026-01-02T00:00:00.000Z")]));
    const theirs = parseRows((await projectCharacters("u2")).value);
    expect(theirs.map((r) => r.id)).toEqual(["c2"]);
  });

  it("удалённое на одном устройстве исчезает и на сервере", async () => {
    await applyCharacters(
      "u1",
      packRows([
        character("c1", "Первый", "2026-01-01T00:00:00.000Z"),
        character("c2", "Второй", "2026-01-01T00:00:00.000Z"),
      ]),
    );
    await applyCharacters("u1", packRows([character("c1", "Первый", "2026-01-02T00:00:00.000Z")]));
    const rows = parseRows((await projectCharacters("u1")).value);
    expect(rows.map((r) => r.id)).toEqual(["c1"]);
  });

  it("время правки — самое позднее из записей", async () => {
    await applyCharacters(
      "u1",
      packRows([
        character("c1", "Первый", "2026-01-01T00:00:00.000Z"),
        character("c2", "Второй", "2026-03-05T00:00:00.000Z"),
      ]),
    );
    expect((await projectCharacters("u1")).updatedAt).toBe("2026-03-05T00:00:00.000Z");
  });

  it("отпечаток ловит правку и не меняется без неё", () => {
    const a = packRows([character("c1", "Гром", "2026-01-01T00:00:00.000Z")]);
    const b = packRows([character("c1", "Гроза", "2026-01-01T00:00:00.000Z")]);
    expect(fingerprint(a)).toBe(fingerprint(a));
    expect(fingerprint(a)).not.toBe(fingerprint(b));
  });
});
