/**
 * Шрифт в PDF: без него кириллица выгружалась мусором.
 */

import { describe, expect, it } from "vitest";
import jsPDF from "jspdf";
import { PDF_FONT, applyPdfFont } from "@/lib/pdf-font";
import { REGULAR_TTF_BASE64, BOLD_TTF_BASE64 } from "@/lib/pdf-font-data";

function decode(base64: string): Uint8Array {
  return Uint8Array.from(Buffer.from(base64, "base64"));
}

describe("шрифт для PDF", () => {
  it("оба начертания на месте и это настоящие шрифты", () => {
    for (const [name, data] of [
      ["обычное", REGULAR_TTF_BASE64],
      ["жирное", BOLD_TTF_BASE64],
    ] as const) {
      const bytes = decode(data);
      expect(bytes.length, name).toBeGreaterThan(10_000);
      // Заголовок TrueType: версия 1.0.
      expect([...bytes.slice(0, 4)], name).toEqual([0x00, 0x01, 0x00, 0x00]);
    }
  });

  it("шрифт урезан: в сборку едет не весь DejaVu", () => {
    // Полный файл — 741 КБ; столько в офлайновой сборке держать незачем.
    expect(decode(REGULAR_TTF_BASE64).length).toBeLessThan(120_000);
  });

  it("после подключения документ знает наш шрифт", () => {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    applyPdfFont(doc);
    const list = doc.getFontList();
    expect(Object.keys(list)).toContain(PDF_FONT);
    expect(list[PDF_FONT]).toEqual(expect.arrayContaining(["normal", "bold"]));
  });

  it("кириллица не роняет выгрузку и попадает в файл", () => {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    applyPdfFont(doc);
    doc.setFont(PDF_FONT, "bold");
    doc.text("Лист персонажа — Мираэль", 20, 30);
    doc.setFont(PDF_FONT, "normal");
    doc.text("Ёжик, щёлочь, съезд", 20, 40);

    const pdf = Buffer.from(doc.output("arraybuffer"));
    // jsPDF вкладывает не весь шрифт, а только использованные буквы, поэтому
    // файл получается небольшим — но шрифт в нём есть.
    expect(pdf.length).toBeGreaterThan(8_000);
    // Имя шрифта записано в самом документе: значит, он вложен, и файл
    // откроется на чужом компьютере.
    expect(pdf.toString("latin1")).toContain("DejaVuSans");
  });
});
