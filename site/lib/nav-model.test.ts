import { describe, it, expect } from "vitest";

import {
  GM_NAV,
  PLAYER_NAV,
  activeNavItem,
  isNavActive,
  navFor,
  tabsFor,
  titleForPath,
} from "./nav-model";

describe("список разделов", () => {
  it("адреса не повторяются", () => {
    for (const nav of [PLAYER_NAV, GM_NAV]) {
      const hrefs = nav.map((i) => i.href);
      expect(new Set(hrefs).size).toBe(hrefs.length);
    }
  });

  it("вкладок ровно пять и среди них есть «Ещё»", () => {
    // Пять — предел, при котором подпись на 390px помещается целиком.
    for (const mode of ["player", "gm"] as const) {
      const tabs = tabsFor(mode);
      expect(tabs.length, mode).toBe(5);
      expect(
        tabs.some((t) => t.href === "/more"),
        mode,
      ).toBe(true);
    }
  });

  it("средняя вкладка — то, ради чего открывают за столом", () => {
    expect(tabsFor("player")[2].href).toBe("/combat");
    expect(tabsFor("gm")[2].href).toBe("/gm/maps");
  });

  it("каждый раздел доступен: он либо вкладка, либо есть на «Ещё»", () => {
    // «Ещё» показывает всё, что не попало во вкладки, поэтому недостижимых
    // разделов быть не может — ради этого список и сведён в один.
    for (const mode of ["player", "gm"] as const) {
      const all = navFor(mode);
      const reachable = new Set([
        ...tabsFor(mode).map((i) => i.href),
        ...all.filter((i) => !i.tab).map((i) => i.href),
      ]);
      expect(reachable.size, mode).toBe(all.length);
    }
  });

  it("у каждого пункта есть значок и группа", () => {
    for (const item of [...PLAYER_NAV, ...GM_NAV]) {
      expect(item.icon.length, item.href).toBeGreaterThan(0);
      expect(["play", "character", "reference", "system"], item.href).toContain(
        item.group,
      );
    }
  });
});

describe("подсветка текущего раздела", () => {
  it("главная подсвечивается только на самой главной", () => {
    expect(isNavActive("/", "/")).toBe(true);
    expect(isNavActive("/", "/character")).toBe(false);
    expect(isNavActive("/gm", "/gm")).toBe(true);
    expect(isNavActive("/gm", "/gm/maps")).toBe(false);
  });

  it("вложенный экран подсвечивает свой раздел", () => {
    expect(isNavActive("/character", "/character/edit")).toBe(true);
    expect(isNavActive("/world", "/world/bestiary/goblin")).toBe(true);
  });

  it("побеждает самое длинное совпадение", () => {
    // Иначе «Генератор» (/encounter) перебивал бы «Трекер» (/encounter/run).
    expect(activeNavItem(GM_NAV, "/encounter/run")?.href).toBe(
      "/encounter/run",
    );
    expect(activeNavItem(GM_NAV, "/encounter")?.href).toBe("/encounter");
  });
});

describe("название экрана в верхней полосе", () => {
  it("для раздела — его подпись", () => {
    expect(titleForPath("player", "/inventory")).toBe("Сумка");
    expect(titleForPath("gm", "/gm/maps")).toBe("Карты");
  });

  it("для экрана вне списка — своё название", () => {
    expect(titleForPath("player", "/characters")).toBe("Персонажи");
    expect(titleForPath("player", "/character/edit")).toBe("Редактирование");
    expect(titleForPath("player", "/settings/server")).toBe(
      "Аккаунт и синхронизация",
    );
  });

  it("для незнакомого адреса — имя приложения", () => {
    expect(titleForPath("player", "/чего-то-нет")).toBe("Roll & Rune");
  });
});
