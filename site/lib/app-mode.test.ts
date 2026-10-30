import { describe, expect, it } from "vitest";

import { isGmRoute } from "./app-mode";

describe("маршруты режима мастера", () => {
  it.each(["/gm", "/gm/", "/gm/maps", "/encounter", "/encounter/run/"])(
    "%s использует оболочку мастера",
    (pathname) => expect(isGmRoute(pathname)).toBe(true),
  );

  it.each(["/", "/combat", "/characters", "/more"])(
    "%s не переключает роль сам",
    (pathname) => expect(isGmRoute(pathname)).toBe(false),
  );
});
