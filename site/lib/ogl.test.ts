/**
 * Текст лицензии в сборке.
 *
 * Проверка не про красоту, а про право: лицензия воспроизводится дословно и
 * целиком, поэтому тест ловит обрезанный, переставленный или потерянный по
 * дороге текст — например, если кто-то решит «сократить длинный пункт».
 */

import { describe, expect, it } from "vitest";
import { OGL_NOTICES, OGL_TEXT, OGL_VERSION } from "@/lib/ogl";

describe("Open Game License", () => {
  it("начинается заголовком и версией", () => {
    expect(OGL_TEXT.startsWith("OPEN GAME LICENSE Version 1.0a")).toBe(true);
    expect(OGL_VERSION).toBe("1.0a");
  });

  it("содержит все пятнадцать пунктов по порядку", () => {
    const titles = [
      "1. Definitions",
      "2. The License",
      "3. Offer and Acceptance",
      "4. Grant and Consideration",
      "5. Representation of Authority to Contribute",
      "6. Notice of License Copyright",
      "7. Use of Product Identity",
      "8. Identification",
      "9. Updating the License",
      "10. Copy of this License",
      "11. Use of Contributor Credits",
      "12. Inability to Comply",
      "13. Termination",
      "14. Reformation",
      "15. COPYRIGHT NOTICE",
    ];
    let cursor = -1;
    for (const title of titles) {
      const at = OGL_TEXT.indexOf(title);
      expect(at, title).toBeGreaterThan(cursor);
      cursor = at;
    }
  });

  it("оговорка о собственности Wizards на месте", () => {
    expect(OGL_TEXT).toContain(
      "The following text is the property of Wizards of the Coast",
    );
  });

  it("пункт 10 — тот самый, из-за которого текст лежит в сборке", () => {
    expect(OGL_TEXT).toContain(
      "You MUST include a copy of this License with every copy of the Open Game Content You Distribute",
    );
  });

  it("уведомления раздела 15 есть и в тексте, и списком", () => {
    expect(OGL_NOTICES).toHaveLength(2);
    for (const notice of OGL_NOTICES) {
      expect(OGL_TEXT, notice).toContain(notice);
    }
    expect(OGL_NOTICES[0]).toContain("Wizards of the Coast");
    expect(OGL_NOTICES[1]).toContain("Paizo Inc.");
  });

  it("текст не обрезан: длина как у полной лицензии", () => {
    // Полный текст — около шести с половиной тысяч знаков. Порог грубый, он
    // ловит именно потерю кусков, а не правку знака препинания.
    expect(OGL_TEXT.length).toBeGreaterThan(6000);
  });

  it("уведомления идут последними: после них лицензия кончается", () => {
    const tail = OGL_TEXT.slice(OGL_TEXT.indexOf("15. COPYRIGHT NOTICE"));
    expect(tail.trim().endsWith("Copyright 2019, Paizo Inc.")).toBe(true);
  });
});
