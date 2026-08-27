import { describe, it, expect } from "vitest";
import {
  centerSquare,
  dataUrlBytes,
  isSupportedImage,
  AVATAR_MAX_BYTES,
} from "@/lib/token-avatar";

describe("обрезка по центру", () => {
  it("широкая картинка обрезается по бокам", () => {
    expect(centerSquare(200, 100)).toEqual({ sx: 50, sy: 0, side: 100 });
  });

  it("высокая — сверху и снизу", () => {
    expect(centerSquare(100, 300)).toEqual({ sx: 0, sy: 100, side: 100 });
  });

  it("квадрат остаётся как есть", () => {
    expect(centerSquare(120, 120)).toEqual({ sx: 0, sy: 0, side: 120 });
  });
});

describe("размер data:URL", () => {
  it("считает байты полезной нагрузки", () => {
    // "AAAA" в base64 — три байта.
    expect(dataUrlBytes("data:image/png;base64,AAAA")).toBe(3);
  });

  it("учитывает выравнивание", () => {
    expect(dataUrlBytes("data:image/png;base64,AA==")).toBe(1);
    expect(dataUrlBytes("data:image/png;base64,AAA=")).toBe(2);
  });

  it("строка без запятой даёт ноль", () => {
    expect(dataUrlBytes("не data url")).toBe(0);
  });

  it("лимит задан и разумен", () => {
    expect(AVATAR_MAX_BYTES).toBeGreaterThan(10 * 1024);
    expect(AVATAR_MAX_BYTES).toBeLessThanOrEqual(100 * 1024);
  });
});

describe("допустимые типы", () => {
  it("png, jpeg, webp и gif проходят", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp", "image/gif"]) {
      expect(isSupportedImage({ type })).toBe(true);
    }
  });

  it("остальное отсекается", () => {
    expect(isSupportedImage({ type: "application/pdf" })).toBe(false);
    expect(isSupportedImage({ type: "image/svg+xml" })).toBe(false);
  });
});
