/**
 * Кириллица в PDF.
 *
 * Встроенные шрифты jsPDF (helvetica и прочие) знают только латиницу: русский
 * текст выгружался мусором — файл скачивался, а прочитать его было нельзя.
 * Поэтому в документ вкладывается свой шрифт, DejaVu Sans, урезанный до
 * латиницы и кириллицы (см. scripts/prepare-pdf-font.py).
 *
 * Вкладывать нужно в каждый документ: шрифт живёт внутри PDF, иначе на чужом
 * компьютере он не откроется.
 */

import type jsPDF from "jspdf";
import { REGULAR_TTF_BASE64, BOLD_TTF_BASE64 } from "@/lib/pdf-font-data";

/** Имя семейства внутри документа. */
export const PDF_FONT = "DejaVuSans";

/**
 * Кладёт шрифт в документ и делает его основным. Дальше работают привычные
 * `doc.setFont(PDF_FONT, "bold")` и `"normal"`.
 */
export function applyPdfFont(doc: jsPDF): void {
  doc.addFileToVFS("DejaVuSans.ttf", REGULAR_TTF_BASE64);
  doc.addFont("DejaVuSans.ttf", PDF_FONT, "normal");
  doc.addFileToVFS("DejaVuSans-Bold.ttf", BOLD_TTF_BASE64);
  doc.addFont("DejaVuSans-Bold.ttf", PDF_FONT, "bold");
  doc.setFont(PDF_FONT, "normal");
}
