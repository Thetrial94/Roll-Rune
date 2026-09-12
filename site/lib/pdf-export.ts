import jsPDF from "jspdf";
import { PDF_FONT, applyPdfFont } from "@/lib/pdf-font";
import type { Pf2eCharacter, Pf2eAttack } from "@/lib/models";
import { effectiveSpeed, syncSkillModifiers } from "@/lib/models";
import { armorSpeedPenalty } from "@/lib/pf2e-armor";
import type { EquipmentBonuses } from "@/lib/combat-stats";
import { computeAc, saveBreakdown } from "@/lib/combat-calc";
import { perceptionTotal, initiativeTotal } from "@/lib/perception-breakdown";
import { latinFileName } from "@/lib/translit";
import { formatAncestry } from "@/lib/ancestries";
import { getFeatsByIds } from "@/lib/feats-data";

/**
 * Выгрузка листа персонажа в PDF.
 *
 * Прежняя выгрузка была лентой таблиц во всю ширину: заголовок, потом восемь
 * таблиц одна под другой с коричневыми шапками. Она занимала две страницы, и
 * вторая была почти пуста — девять строк навыков и языки. Владелец попросил
 * лист покрасивее, с портретом и на одном A4.
 *
 * Теперь это лист в три столбца — той же раскладки, что на экране и на бумажном
 * листе второй редакции: слева числа персонажа, посередине навыки, справа удары,
 * владения и черты. Рисуется вручную, без autoTable: таблице нельзя сказать
 * «встань в столбец шириной шестьдесят миллиметров и посчитай, сколько ты
 * заняла», а лист должен уместиться на страницу.
 *
 * Черт в прежней выгрузке не было вовсе, хотя на листе они есть.
 */

const PAGE = { w: 210, h: 297 };
const MARGIN = 10;
const CONTENT_W = PAGE.w - MARGIN * 2;
const GUTTER = 5;
const COL_W = (CONTENT_W - GUTTER * 2) / 3;
const COL_X = [MARGIN, MARGIN + COL_W + GUTTER, MARGIN + (COL_W + GUTTER) * 2];
/** Ниже этой отметки ничего не рисуем: там подпись страницы. */
const PAGE_BOTTOM = PAGE.h - 14;

const INK = { r: 38, g: 30, b: 24 };
const MUTED = { r: 122, g: 110, b: 100 };
const COPPER = { r: 150, g: 78, b: 34 };
const HAIRLINE = { r: 214, g: 202, b: 188 };
const WASH = { r: 250, g: 246, b: 240 };

export interface PdfBlock {
  title: string;
  column: number;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Что получилось на листе: по этому отчёту проверки ищут наложения. */
export interface PdfLayout {
  pages: number;
  blocks: PdfBlock[];
}

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

function formatMod(v: number): string {
  return v >= 0 ? `+${v}` : `${v}`;
}

const ZERO_BONUSES: EquipmentBonuses = {
  ac: 0,
  fortitude: 0,
  reflex: 0,
  will: 0,
  meleeAttack: 0,
  rangedAttack: 0,
  meleeDamage: 0,
  rangedDamage: 0,
};

const RANK_SHORT: Record<string, string> = {
  untrained: "—",
  trained: "изуч",
  expert: "эксп",
  master: "мастер",
  legendary: "легенда",
};

const RANK_PIPS: Record<string, number> = {
  untrained: 0,
  trained: 1,
  expert: 2,
  master: 3,
  legendary: 4,
};

const FEAT_TYPE_LABEL: Record<string, string> = {
  class: "классовая",
  race: "расовая",
  general: "общая",
  skill: "навыка",
};

/**
 * Применяет руну мощи (Разящую): умножает кости урона в строке вида «1к8+3»
 * на 1 + extraDice (как в UI на AttackSection).
 */
function applyStrikingDice(damage: string, extraDice: number): string {
  if (!extraDice || extraDice <= 0) return damage;
  const multiplier = 1 + extraDice;
  return damage.replace(/^(\d+)\s*к\s*(\d+)/i, (_m, count, sides) => {
    return `${parseInt(count, 10) * multiplier}к${sides}`;
  });
}

/** Приписка к скорости: типы передвижения и, если есть, штраф от брони. */
function speedNote(character: Pf2eCharacter): string {
  const penalty = armorSpeedPenalty(
    character.armorType ?? "",
    character.strength,
  );
  const types = character.speedTypes && character.speedTypes !== "—"
    ? character.speedTypes
    : "";
  if (penalty === 0) return types;
  const armor = `−${penalty} фт за броню`;
  return types ? `${types}; ${armor}` : armor;
}

/**
 * Холст листа: помнит, сколько занято в каждом из трёх столбцов, сам переносит
 * столбец на новую страницу и записывает, что и где нарисовано.
 */
class Sheet {
  doc: jsPDF;
  /** Низ занятого в столбце, по странице. */
  private bottom: number[];
  private page: number[];
  private pages = 1;
  readonly blocks: PdfBlock[] = [];

  constructor(doc: jsPDF, top: number) {
    this.doc = doc;
    this.bottom = [top, top, top];
    this.page = [1, 1, 1];
  }

  private goToPage(n: number) {
    while (this.pages < n) {
      this.doc.addPage();
      this.pages += 1;
    }
    this.doc.setPage(n);
  }

  get pageCount(): number {
    return this.pages;
  }

  /**
   * Отводит в столбце место под карточку высотой h, рисует рамку с заголовком
   * и отдаёт рисовальщику внутреннюю область.
   */
  card(
    column: number,
    title: string,
    h: number,
    draw: (x: number, y: number, w: number) => void,
  ) {
    const boxH = h + (title ? 7 : 0) + 4;
    if (this.bottom[column] + boxH > PAGE_BOTTOM) {
      this.page[column] += 1;
      this.bottom[column] = MARGIN;
    }
    const page = this.page[column];
    const x = COL_X[column];
    const y = this.bottom[column];
    this.goToPage(page);

    this.doc.setFillColor(WASH.r, WASH.g, WASH.b);
    this.doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
    this.doc.setLineWidth(0.3);
    this.doc.roundedRect(x, y, COL_W, boxH, 1.8, 1.8, "FD");

    let inner = y + 3;
    if (title) {
      this.doc.setFont(PDF_FONT, "bold");
      this.doc.setFontSize(7.5);
      this.doc.setTextColor(COPPER.r, COPPER.g, COPPER.b);
      this.doc.text(title.toUpperCase(), x + 3, inner + 2.4);
      this.doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
      this.doc.line(x + 3, inner + 4, x + COL_W - 3, inner + 4);
      inner += 7;
    }
    draw(x + 3, inner, COL_W - 6);

    this.blocks.push({ title, column, page, x, y, w: COL_W, h: boxH });
    this.bottom[column] = y + boxH + 3;
  }

  /** Низ занятого в столбце, если столбец ещё на первой странице. */
  bottomOnFirstPage(): number | null {
    if (this.page.some((p) => p !== 1)) return null;
    return Math.max(...this.bottom);
  }

  /**
   * Полоса во всю ширину листа. Нужна для «Заметок»: у персонажа пятого уровня
   * данных на A4 не хватает, и без неё треть страницы оставалась белой.
   */
  band(title: string, top: number, h: number, draw: (x: number, y: number, w: number) => void) {
    this.goToPage(1);
    this.doc.setFillColor(WASH.r, WASH.g, WASH.b);
    this.doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
    this.doc.setLineWidth(0.3);
    this.doc.roundedRect(MARGIN, top, CONTENT_W, h, 1.8, 1.8, "FD");
    this.doc.setFont(PDF_FONT, "bold");
    this.doc.setFontSize(7.5);
    this.doc.setTextColor(COPPER.r, COPPER.g, COPPER.b);
    this.doc.text(title.toUpperCase(), MARGIN + 3, top + 5.4);
    this.doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
    this.doc.line(MARGIN + 3, top + 7, PAGE.w - MARGIN - 3, top + 7);
    draw(MARGIN + 3, top + 12, CONTENT_W - 6);
    this.blocks.push({ title, column: -1, page: 1, x: MARGIN, y: top, w: CONTENT_W, h });
  }

  layout(): PdfLayout {
    return { pages: this.pages, blocks: this.blocks };
  }
}

/** Подпись мелким серым над значением. */
function label(doc: jsPDF, text: string, x: number, y: number) {
  doc.setFont(PDF_FONT, "bold");
  doc.setFontSize(5.6);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text(text.toUpperCase(), x, y);
}

function value(doc: jsPDF, text: string, x: number, y: number, size = 8.5) {
  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(size);
  doc.setTextColor(INK.r, INK.g, INK.b);
  doc.text(text, x, y);
}

/** Кружки владения, как столбик точек на экране. */
function pips(doc: jsPDF, filled: number, x: number, y: number) {
  for (let i = 0; i < 4; i++) {
    const cx = x + i * 2.2;
    if (i < filled) {
      doc.setFillColor(COPPER.r, COPPER.g, COPPER.b);
      doc.circle(cx, y, 0.75, "F");
    } else {
      doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
      doc.setLineWidth(0.2);
      doc.circle(cx, y, 0.75, "S");
    }
  }
}

export interface PdfOptions {
  /** Портрет как data-URL (PNG или JPEG). Собирается на стороне браузера. */
  portrait?: string;
  /** Дата в подписи — задаётся в проверках, чтобы не зависеть от часов. */
  today?: Date;
}

export function buildCharacterPdf(
  character: Pf2eCharacter,
  options: PdfOptions = {},
): { doc: jsPDF; layout: PdfLayout } {
  const bonuses =
    (
      character as Pf2eCharacter & {
        _equipmentBonuses?: EquipmentBonuses;
      }
    )._equipmentBonuses ?? ZERO_BONUSES;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  applyPdfFont(doc);

  /* ── Шапка ───────────────────────────────────────────────────────────── */
  const headTop = MARGIN;
  const headH = 26;
  doc.setFillColor(WASH.r, WASH.g, WASH.b);
  doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN, headTop, CONTENT_W, headH, 2, 2, "FD");

  const portraitSide = 20;
  const portraitX = MARGIN + 3;
  const portraitY = headTop + 3;
  let named = false;
  if (options.portrait) {
    try {
      const kind = options.portrait.startsWith("data:image/png")
        ? "PNG"
        : "JPEG";
      doc.addImage(
        options.portrait,
        kind,
        portraitX,
        portraitY,
        portraitSide,
        portraitSide,
        undefined,
        "FAST",
      );
      named = true;
    } catch {
      // Портрет не обязателен: лист должен выгружаться и без картинки.
    }
  }
  if (!named) {
    doc.setFillColor(COPPER.r, COPPER.g, COPPER.b);
    doc.roundedRect(portraitX, portraitY, portraitSide, portraitSide, 2, 2, "F");
    doc.setFont(PDF_FONT, "bold");
    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text(
      (character.name || "?").trim().charAt(0).toUpperCase() || "?",
      portraitX + portraitSide / 2,
      portraitY + portraitSide / 2 + 2.2,
      { align: "center" },
    );
  }

  const textX = portraitX + portraitSide + 4;
  doc.setFont(PDF_FONT, "bold");
  doc.setFontSize(15);
  doc.setTextColor(COPPER.r, COPPER.g, COPPER.b);
  doc.text(character.name || "Без имени", textX, headTop + 9);

  const subtitle = [
    formatAncestry(character),
    `${character.characterClass} ${character.level} ур.`,
    character.background,
  ]
    .filter(Boolean)
    .join(" · ");
  doc.setFont(PDF_FONT, "normal");
  doc.setFontSize(8);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text(subtitle, textX, headTop + 13.6);

  // Мелкие поля шапки. Раньше «Мировоззрение» и строка уровня печатались на
  // одной высоте и наезжали друг на друга: строка уровня ставилась от своего
  // курсора, а поля — от своего.
  const headFields: [string, string][] = [
    ["Игрок", character.playerName || "—"],
    ["Мировоззрение", character.alignment || "—"],
    ["Божество", character.deity || "—"],
    ["Размер", character.size || "—"],
    ["Очки героя", String(character.heroPoints ?? 0)],
  ];
  const fieldW = (PAGE.w - MARGIN - 3 - textX) / headFields.length;
  headFields.forEach(([k, v], i) => {
    const x = textX + fieldW * i;
    label(doc, k, x, headTop + 19);
    value(doc, v, x, headTop + 23, 7.5);
  });

  const sheet = new Sheet(doc, headTop + headH + 4);

  /* ── Столбец 1: числа персонажа ──────────────────────────────────────── */
  const abilities: [string, keyof Pf2eCharacter][] = [
    ["СИЛ", "strength"],
    ["ЛОВ", "dexterity"],
    ["ТЕЛ", "constitution"],
    ["ИНТ", "intelligence"],
    ["МУД", "wisdom"],
    ["ХАР", "charisma"],
  ];
  sheet.card(0, "Характеристики", 26, (x, y, w) => {
    const cw = w / 2;
    abilities.forEach(([name, key], i) => {
      const cx = x + (i % 2) * cw;
      const cy = y + Math.floor(i / 2) * 8.6;
      doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
      doc.setLineWidth(0.2);
      doc.circle(cx + 3.4, cy + 1.4, 3.4, "S");
      const val = character[key] as number;
      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(7);
      doc.setTextColor(COPPER.r, COPPER.g, COPPER.b);
      doc.text(formatMod(abilityMod(val)), cx + 3.4, cy + 2.6, {
        align: "center",
      });
      label(doc, name, cx + 8.4, cy);
      value(doc, String(val), cx + 8.4, cy + 3.6, 8);
    });
  });

  sheet.card(0, "", 4, (x, y, w) => {
    label(doc, "КС класса", x, y + 1);
    doc.setFont(PDF_FONT, "bold");
    doc.setFontSize(10);
    doc.setTextColor(INK.r, INK.g, INK.b);
    doc.text(String(character.classDc), x + w, y + 2, { align: "right" });
  });

  const saves: [string, "fortitude" | "reflex" | "will"][] = [
    ["Стойкость", "fortitude"],
    ["Реакция", "reflex"],
    ["Воля", "will"],
  ];
  sheet.card(0, "КД и спасброски", 44, (x, y, w) => {
    const ac = computeAc(character, bonuses.ac);
    doc.setDrawColor(COPPER.r, COPPER.g, COPPER.b);
    doc.setLineWidth(0.4);
    doc.circle(x + 7, y + 5, 7, "S");
    doc.setFont(PDF_FONT, "bold");
    doc.setFontSize(13);
    doc.setTextColor(INK.r, INK.g, INK.b);
    doc.text(String(ac), x + 7, y + 7, { align: "center" });
    label(doc, "КД", x + 7, y + 13.6);

    label(doc, "База", x + 18, y + 1.5);
    value(doc, String(character.acBase ?? 10), x + 18, y + 4.6, 7.5);
    label(doc, "Доспех", x + 32, y + 1.5);
    value(doc, String(character.acArmor ?? 0), x + 32, y + 4.6, 7.5);
    label(doc, "Щит", x + 46, y + 1.5);
    value(doc, String(character.acShield ?? 0), x + 46, y + 4.6, 7.5);

    // Разбор стоит строкой ниже, а не справа от итога: в столбце шириной
    // пятьдесят четыре миллиметра «база +9 · спос +2 · предм +0» не помещалось
    // рядом с числом и наезжало на него.
    saves.forEach(([name, key], i) => {
      const p = saveBreakdown(character, key, bonuses);
      const ry = y + 18 + i * 8.4;
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(INK.r, INK.g, INK.b);
      doc.text(name, x, ry);
      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(10);
      doc.setTextColor(COPPER.r, COPPER.g, COPPER.b);
      doc.text(formatMod(p.total), x + w, ry, { align: "right" });
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(6.2);
      doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
      doc.text(
        `база ${formatMod(p.proficiency)} · спос ${formatMod(p.ability)} · предм ${formatMod(p.item)} · врем ${formatMod(p.temp)}`,
        x,
        ry + 3.2,
      );
      if (i < saves.length - 1) {
        doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
        doc.setLineWidth(0.2);
        doc.line(x, ry + 5.4, x + w, ry + 5.4);
      }
    });
  });

  sheet.card(0, "Здоровье и внимание", 20, (x, y, w) => {
    doc.setFont(PDF_FONT, "bold");
    doc.setFontSize(13);
    doc.setTextColor(COPPER.r, COPPER.g, COPPER.b);
    doc.text(`${character.hpCurrent} / ${character.hpMax}`, x, y + 4);
    label(doc, "Очки здоровья", x, y + 7.6);

    label(doc, "Умирание", x + 30, y);
    value(doc, String(character.dying ?? 0), x + 30, y + 3.4, 8);
    label(doc, "Ранен", x + 45, y);
    value(doc, String(character.wounded ?? 0), x + 45, y + 3.4, 8);

    label(doc, "Внимание", x, y + 12);
    value(doc, formatMod(perceptionTotal(character)), x, y + 15.6, 8.5);
    label(doc, "Инициатива", x + 20, y + 12);
    value(doc, formatMod(initiativeTotal(character)), x + 20, y + 15.6, 8.5);
    label(doc, "Скорость", x + 42, y + 12);
    value(doc, `${effectiveSpeed(character)} фт`, x + 42, y + 15.6, 8.5);

    const note = [character.senses, speedNote(character)]
      .filter(Boolean)
      .join(" · ");
    if (note) {
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(5.8);
      doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
      doc.text(doc.splitTextToSize(note, w)[0] ?? "", x, y + 19);
    }
  });

  const guards = [
    character.resistances ? `Сопротивления: ${character.resistances}` : "",
    character.immunities ? `Иммунитеты: ${character.immunities}` : "",
    character.conditions ? `Состояния: ${character.conditions}` : "",
  ].filter(Boolean);
  if (guards.length) {
    const lines = guards.flatMap((g) =>
      doc.splitTextToSize(g, COL_W - 6) as string[],
    );
    sheet.card(0, "Стойкость к урону", lines.length * 3.4, (x, y, w) => {
      void w;
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(7);
      doc.setTextColor(INK.r, INK.g, INK.b);
      lines.forEach((l, i) => doc.text(l, x, y + i * 3.4));
    });
  }

  /* ── Столбец 2: навыки и языки ───────────────────────────────────────── */
  const skills = syncSkillModifiers(character);
  if (skills.length) {
    sheet.card(1, "Навыки", skills.length * 4.2 + 1, (x, y, w) => {
      skills.forEach((s, i) => {
        const ry = y + i * 4.2;
        if (i % 2 === 1) {
          doc.setFillColor(244, 238, 230);
          doc.rect(x - 1.5, ry - 2.7, w + 3, 4.2, "F");
        }
        doc.setFont(PDF_FONT, "normal");
        doc.setFontSize(7);
        doc.setTextColor(INK.r, INK.g, INK.b);
        doc.text(s.name, x, ry);
        doc.setFont(PDF_FONT, "bold");
        doc.setFontSize(7.5);
        doc.text(formatMod(s.total), x + w - 11, ry, { align: "right" });
        pips(doc, RANK_PIPS[s.proficiencyLevel] ?? 0, x + w - 8.4, ry - 0.9);
      });
    });
  }

  if (character.languages) {
    const lines = doc.splitTextToSize(
      character.languages,
      COL_W - 6,
    ) as string[];
    sheet.card(1, "Языки", lines.length * 3.4, (x, y) => {
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(7);
      doc.setTextColor(INK.r, INK.g, INK.b);
      lines.forEach((l, i) => doc.text(l, x, y + i * 3.4));
    });
  }

  /* ── Столбец 3: удары, владения, черты ───────────────────────────────── */
  const strike = (
    title: string,
    list: Pf2eAttack[],
    attackBonus: number,
    damageDice: number,
  ) => {
    if (!list.length) return;
    sheet.card(2, title, list.length * 8, (x, y, w) => {
      list.forEach((a, i) => {
        const ry = y + i * 8;
        doc.setFont(PDF_FONT, "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(INK.r, INK.g, INK.b);
        doc.text(
          (doc.splitTextToSize(a.name, w - 12) as string[])[0] ?? a.name,
          x,
          ry,
        );
        doc.setFont(PDF_FONT, "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(COPPER.r, COPPER.g, COPPER.b);
        doc.text(formatMod(a.bonus + attackBonus), x + w, ry, {
          align: "right",
        });
        doc.setFont(PDF_FONT, "normal");
        doc.setFontSize(6.4);
        doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
        const note = [
          applyStrikingDice(a.damage, damageDice),
          a.traits || "",
        ]
          .filter(Boolean)
          .join(" · ");
        doc.text(
          (doc.splitTextToSize(note, w) as string[])[0] ?? note,
          x,
          ry + 3.4,
        );
        if (i < list.length - 1) {
          doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
          doc.setLineWidth(0.2);
          doc.line(x, ry + 5.4, x + w, ry + 5.4);
        }
      });
    });
  };
  strike(
    "Атаки ближнего боя",
    character.meleeAttacks ?? [],
    bonuses.meleeAttack,
    bonuses.meleeDamage,
  );
  strike(
    "Атаки дальнего боя",
    character.rangedAttacks ?? [],
    bonuses.rangedAttack,
    bonuses.rangedDamage,
  );

  const profCard = (
    title: string,
    list: { name: string; proficiencyLevel: string }[],
  ) => {
    if (!list.length) return;
    sheet.card(2, title, list.length * 4, (x, y, w) => {
      list.forEach((p, i) => {
        const ry = y + i * 4;
        doc.setFont(PDF_FONT, "normal");
        doc.setFontSize(7);
        doc.setTextColor(INK.r, INK.g, INK.b);
        doc.text(p.name, x, ry);
        doc.setFontSize(6.2);
        doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
        doc.text(RANK_SHORT[p.proficiencyLevel] ?? "—", x + w - 10, ry, {
          align: "right",
        });
        pips(doc, RANK_PIPS[p.proficiencyLevel] ?? 0, x + w - 8.4, ry - 0.9);
      });
    });
  };
  profCard("Владение оружием", character.weaponProficiencies ?? []);
  profCard("Владение бронёй", character.armorProficiencies ?? []);

  // Черт в прежней выгрузке не было вовсе, хотя на листе они есть и игрок
  // именно по ним вспоминает, что умеет.
  const feats = getFeatsByIds(character.feats ?? []);
  if (feats.length) {
    sheet.card(2, "Черты", feats.length * 4.6, (x, y, w) => {
      feats.forEach((f, i) => {
        const ry = y + i * 4.6;
        doc.setFont(PDF_FONT, "normal");
        doc.setFontSize(7);
        doc.setTextColor(INK.r, INK.g, INK.b);
        doc.text(
          (doc.splitTextToSize(f.name, w - 22) as string[])[0] ?? f.name,
          x,
          ry,
        );
        doc.setFontSize(6);
        doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
        doc.text(
          `${FEAT_TYPE_LABEL[f.type] ?? f.type} · ур. ${f.level}`,
          x + w,
          ry,
          { align: "right" },
        );
      });
    });
  }

  // Заклинания на листе хранятся строками — печатаем их списком как есть.
  const spells = character.spells ?? [];
  if (spells.length) {
    sheet.card(2, "Заклинания", spells.length * 4, (x, y, w) => {
      spells.forEach((s, i) => {
        const ry = y + i * 4;
        doc.setFont(PDF_FONT, "normal");
        doc.setFontSize(7);
        doc.setTextColor(INK.r, INK.g, INK.b);
        doc.text((doc.splitTextToSize(s, w) as string[])[0] ?? s, x, ry);
      });
    });
  }

  /* ── Заметки: добираем лист до края A4 ───────────────────────────────── */
  const filled = sheet.bottomOnFirstPage();
  if (filled !== null && PAGE_BOTTOM - filled > 28) {
    const h = PAGE_BOTTOM - filled;
    sheet.band("Заметки", filled, h, (x, y, w) => {
      doc.setDrawColor(HAIRLINE.r, HAIRLINE.g, HAIRLINE.b);
      doc.setLineWidth(0.2);
      for (let ly = y + 2; ly < filled + h - 4; ly += 7) {
        doc.line(x, ly, x + w, ly);
      }
    });
  }

  /* ── Подпись страниц ─────────────────────────────────────────────────── */
  const today = options.today ?? new Date();
  const pageCount = sheet.pageCount;
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont(PDF_FONT, "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
    doc.text(
      `Roll & Rune · ${character.name} · ${today.toLocaleDateString("ru-RU")}`,
      MARGIN,
      PAGE.h - 8,
    );
    if (pageCount > 1) {
      doc.text(`Стр. ${i} из ${pageCount}`, PAGE.w - MARGIN, PAGE.h - 8, {
        align: "right",
      });
    }
  }

  return { doc, layout: sheet.layout() };
}

export function exportCharacterPdf(
  character: Pf2eCharacter,
  options: PdfOptions = {},
): string {
  const { doc } = buildCharacterPdf(character, options);
  // Имя латиницей: кириллица в имени загрузки теряется, и файл сохраняется
  // как «download» без расширения.
  const fileName = `personazh-${latinFileName(character.name, "bez-imeni")}.pdf`;
  doc.save(fileName);
  return fileName;
}
