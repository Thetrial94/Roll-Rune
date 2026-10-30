import { describe, expect, it } from "vitest";

import { isNavActive, normalizePathname, titleForPath } from "./nav-model";

describe("нормализация маршрута", () => {
  it("убирает завершающий слэш, query и hash", () => {
    expect(normalizePathname("/more/")).toBe("/more");
    expect(normalizePathname("/gm/maps/?from=menu#top")).toBe("/gm/maps");
  });

  it("сохраняет активный раздел и заголовок со слэшем", () => {
    expect(isNavActive("/more", "/more/")).toBe(true);
    expect(titleForPath("gm", "/gm/maps/")).toBe(
      titleForPath("gm", "/gm/maps"),
    );
  });
});
