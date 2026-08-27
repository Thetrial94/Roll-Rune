import { describe, expect, it } from "vitest";
import {
  CONDITIONS,
  DC_ADJUSTMENTS,
  REFERENCE_MAX_LEVEL,
  REFERENCE_MIN_LEVEL,
  SIMPLE_DCS,
  dcForLevel,
  levelDcTable,
} from "./gm-reference";

describe("ширма мастера", () => {
  it("сложности по уровню совпадают с книгой", () => {
    expect(dcForLevel(-1)).toBe(13);
    expect(dcForLevel(0)).toBe(14);
    expect(dcForLevel(1)).toBe(15);
    expect(dcForLevel(5)).toBe(20);
    expect(dcForLevel(10)).toBe(27);
    expect(dcForLevel(15)).toBe(34);
    expect(dcForLevel(20)).toBe(40);
  });

  it("за пределами таблицы берутся крайние значения", () => {
    expect(dcForLevel(-99)).toBe(13);
    expect(dcForLevel(99)).toBe(40);
    expect(dcForLevel(3.4)).toBe(18);
  });

  it("таблица непрерывна и не убывает", () => {
    const rows = levelDcTable();
    expect(rows).toHaveLength(REFERENCE_MAX_LEVEL - REFERENCE_MIN_LEVEL + 1);
    expect(rows[0].level).toBe(REFERENCE_MIN_LEVEL);
    expect(rows[rows.length - 1].level).toBe(REFERENCE_MAX_LEVEL);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].level).toBe(rows[i - 1].level + 1);
      expect(rows[i].dc).toBeGreaterThanOrEqual(rows[i - 1].dc);
    }
  });

  it("простые сложности растут по рангу", () => {
    const values = SIMPLE_DCS.map((r) => r.dc);
    expect(values).toEqual([10, 15, 20, 30, 40]);
  });

  it("поправки идут от послаблений к усложнениям", () => {
    const values = DC_ADJUSTMENTS.map((a) => a.value);
    expect(values).toEqual([-10, -5, -2, 2, 5, 10]);
  });

  it("справка по состояниям заполнена без пустых записей", () => {
    expect(CONDITIONS.length).toBeGreaterThan(10);
    for (const entry of CONDITIONS) {
      expect(entry.name.trim().length).toBeGreaterThan(0);
      expect(entry.text.trim().length).toBeGreaterThan(10);
    }
  });
});
