/**
 * Разбор мировоззрения. Главное здесь — что «Законопослушно-добрый» больше не
 * считается злым: на этом ломались требования черт.
 */

import { describe, expect, it } from "vitest";
import {
  isChaotic,
  isEvil,
  isGood,
  isLawful,
  matchesAxis,
  parseAlignment,
} from "@/lib/alignment";

describe("разбор строки", () => {
  it("две оси из полного названия", () => {
    expect(parseAlignment("Законопослушно-добрый")).toEqual({
      law: "lawful",
      moral: "good",
    });
    expect(parseAlignment("Хаотично-злая")).toEqual({
      law: "chaotic",
      moral: "evil",
    });
  });

  it("«Нейтральный» — нейтралитет по обеим осям", () => {
    expect(parseAlignment("Нейтральный")).toEqual({
      law: "neutral",
      moral: "neutral",
    });
  });

  it("половинчатый нейтралитет разбирается по частям", () => {
    expect(parseAlignment("Нейтрально-злый")).toEqual({
      law: "neutral",
      moral: "evil",
    });
    expect(parseAlignment("Законопослушно-нейтральный")).toEqual({
      law: "lawful",
      moral: "neutral",
    });
  });

  it("сокращения понимаются, латинские тоже", () => {
    expect(parseAlignment("ЗД")).toEqual({ law: "lawful", moral: "good" });
    expect(parseAlignment("хз")).toEqual({ law: "chaotic", moral: "evil" });
    expect(parseAlignment("LG")).toEqual({ law: "lawful", moral: "good" });
    expect(parseAlignment("NE")).toEqual({ law: "neutral", moral: "evil" });
  });

  it("пустое и непонятное не выдумывается", () => {
    expect(parseAlignment("")).toEqual({ law: null, moral: null });
    expect(parseAlignment(null)).toEqual({ law: null, moral: null });
    expect(parseAlignment("Странник дорог")).toEqual({ law: null, moral: null });
  });
});

describe("оси по отдельности", () => {
  it("законопослушно-добрый — добрый и законопослушный, но не злой", () => {
    const a = "Законопослушно-добрый";
    expect(isGood(a)).toBe(true);
    expect(isLawful(a)).toBe(true);
    // Ровно та ошибка, из-за которой всё это написано: раньше проверка шла
    // подстрокой «З», и добрый жрец проходил как злой.
    expect(isEvil(a)).toBe(false);
  });

  it("хаотично-злая — злая и хаотичная", () => {
    expect(isEvil("Хаотично-злая")).toBe(true);
    expect(isChaotic("Хаотично-злая")).toBe(true);
    expect(isGood("Хаотично-злая")).toBe(false);
  });
});

describe("сверка с требованием", () => {
  it("совпадение и несовпадение", () => {
    expect(matchesAxis("Нейтрально-злой", "evil")).toBe(true);
    expect(matchesAxis("Нейтрально-злой", "good")).toBe(false);
    expect(matchesAxis("Законопослушно-добрый", "lawful")).toBe(true);
    expect(matchesAxis("Законопослушно-добрый", "chaotic")).toBe(false);
  });

  it("незаполненное поле — «неизвестно», а не отказ", () => {
    expect(matchesAxis("", "evil")).toBeNull();
    expect(matchesAxis("Странник", "evil")).toBeNull();
    // По одной оси может быть известно, а по другой нет.
    expect(matchesAxis("Злой", "evil")).toBe(true);
    expect(matchesAxis("Злой", "lawful")).toBeNull();
  });
});
