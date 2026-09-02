/**
 * Печатный набор на бумаге. Считает `lib/print-kit.ts`, здесь только jsPDF.
 */

import jsPDF from "jspdf";

import { PDF_FONT, applyPdfFont } from "@/lib/pdf-font";
import type { InventoryItem, Pf2eCharacter } from "@/lib/models";
import { buildPrintKit, type BoxRow } from "@/lib/print-kit";
import { latinFileName } from "@/lib/translit";

const MARGIN = 14;
const BOX = 4.2;
const BOX_GAP = 1.2;
/** Клетки идут по десять в ряд: так их считают глазами, не пересчитывая. */
const PER_ROW = 10;
/** Отступ между десятками, чтобы ряд читался как 10 + 10 + 10. */
const GROUP_GAP = 2.2;

export function exportPrintKit(
  character: Pf2eCharacter,
  items: InventoryItem[] = []
): string {
  const kit = buildPrintKit(character, items);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  applyPdfFont(doc);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - MARGIN * 2;
  let y = MARGIN;

  function newPageIfNeeded(need: number) {
    if (y + need > pageHeight - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  }

  function sectionTitle(title: string) {
    newPageIfNeeded(12);
    doc.setFontSize(11);
    doc.setFont(PDF_FONT, "bold");
    doc.setTextColor(120, 50, 20);
    doc.text(title, MARGIN, y);
    y += 5;
  }

  // ── Шапка ──
  doc.setFontSize(18);
  doc.setFont(PDF_FONT, "bold");
  doc.setTextColor(120, 50, 20);
  doc.text(kit.title, MARGIN, y);
  y += 6;
  doc.setFontSize(10);
  doc.setFont(PDF_FONT, "normal");
  doc.setTextColor(90, 90, 90);
  doc.text(kit.subtitle, MARGIN, y);
  y += 4;
  doc.setFontSize(8);
  doc.text(
    "Печатный набор: только то, что тратится за игру. Отмечайте карандашом.",
    MARGIN,
    y
  );
  y += 4;
  doc.setDrawColor(180, 130, 80);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y, pageWidth - MARGIN, y);
  y += 6;

  // ── Расходуемое ──
  sectionTitle("Расходуемое");
  for (const row of kit.resources) {
    drawBoxRow(row);
  }

  function drawBoxRow(row: BoxRow) {
    const rows = Math.ceil(row.boxes / PER_ROW) || 1;
    newPageIfNeeded(rows * (BOX + BOX_GAP) + 8);

    doc.setFontSize(8);
    doc.setFont(PDF_FONT, "bold");
    doc.setTextColor(60, 60, 60);
    doc.text(row.label, MARGIN, y + BOX - 1);

    // Ширину подписи меряем, а не угадываем: «Малое целебное зелье» длиннее
    // «Хитов» вдвое и налезало на клетки.
    const labelWidth = Math.max(26, doc.getTextWidth(row.label) + 3);
    let drawn = 0;
    let lineY = y;
    doc.setDrawColor(140, 140, 140);
    doc.setLineWidth(0.25);

    while (drawn < row.boxes) {
      const inThisRow = Math.min(PER_ROW, row.boxes - drawn);
      for (let i = 0; i < inThisRow; i++) {
        const x =
          MARGIN + labelWidth + i * (BOX + BOX_GAP) + Math.floor(i / 5) * GROUP_GAP;
        if (row.shape === "circle") {
          doc.circle(x + BOX / 2, lineY + BOX / 2, BOX / 2);
        } else {
          doc.rect(x, lineY, BOX, BOX);
        }
      }
      drawn += inThisRow;
      lineY += BOX + BOX_GAP;
    }

    if (row.hint) {
      doc.setFontSize(7);
      doc.setFont(PDF_FONT, "normal");
      doc.setTextColor(150, 150, 150);
      doc.text(row.hint, MARGIN, lineY + 1.5);
      lineY += 3.5;
    }
    y = lineY + 2;
  }

  // ── Удары ──
  if (kit.strikes.length > 0) {
    y += 2;
    sectionTitle("Удары");
    for (const strike of kit.strikes) {
      newPageIfNeeded(7);
      doc.setFontSize(9);
      doc.setFont(PDF_FONT, "normal");
      doc.setTextColor(30, 30, 30);
      doc.text(`${strike.name}  ${strike.bonus}  ${strike.damage}`, MARGIN, y);
      // Пустые кружки под серию атак: −0, −5, −10 за ход.
      doc.setDrawColor(140, 140, 140);
      for (let i = 0; i < 3; i++) {
        doc.circle(pageWidth - MARGIN - 4 - i * 6, y - 1.2, 1.6);
      }
      y += 6;
    }
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text("Кружки справа — серия атак в ходу: −0, −5, −10", MARGIN, y);
    y += 4;
  }

  // ── Расходники ──
  if (kit.consumables.length > 0) {
    y += 2;
    sectionTitle("Расходники");
    for (const item of kit.consumables) {
      drawBoxRow({
        label: trim(item.name, 30),
        boxes: Math.min(item.quantity, 30),
        shape: "square",
      });
    }
  }

  // ── Состояния ──
  y += 2;
  sectionTitle("Состояния");
  doc.setFontSize(8);
  doc.setFont(PDF_FONT, "normal");
  doc.setTextColor(60, 60, 60);
  const perColumn = Math.ceil(kit.conditions.length / 3);
  const columnWidth = contentWidth / 3;
  const startY = y;
  let maxY = y;
  kit.conditions.forEach((name, index) => {
    const column = Math.floor(index / perColumn);
    const row = index % perColumn;
    const x = MARGIN + column * columnWidth;
    const lineY = startY + row * 5;
    doc.setDrawColor(140, 140, 140);
    doc.rect(x, lineY - 2.6, 3, 3);
    doc.text(name, x + 4.5, lineY);
    maxY = Math.max(maxY, lineY);
  });
  y = maxY + 6;

  // ── Подвал ──
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setFont(PDF_FONT, "normal");
    doc.setTextColor(150, 150, 150);
    doc.text(
      `Roll & Rune — печатный набор — ${kit.title}`,
      MARGIN,
      pageHeight - 8
    );
    doc.text(`Стр. ${i} из ${pages}`, pageWidth - MARGIN, pageHeight - 8, {
      align: "right",
    });
  }

  // Кириллица в имени загрузки теряется — файл сохранился бы как «download».
  const fileName = `nabor-${latinFileName(character.name, "personazh")}.pdf`;
  doc.save(fileName);
  return fileName;
}

function trim(value: string, max: number): string {
  return value.length > max ? value.slice(0, max - 1) + "…" : value;
}
