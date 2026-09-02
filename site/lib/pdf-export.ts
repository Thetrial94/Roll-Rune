import jsPDF from "jspdf";
import { PDF_FONT, applyPdfFont } from "@/lib/pdf-font";
import { autoTable } from "jspdf-autotable";
import type { Pf2eCharacter, Pf2eSkill, Pf2eAttack } from "@/lib/models";
import { effectiveSpeed, syncSkillModifiers } from "@/lib/models";
import { armorSpeedPenalty } from "@/lib/pf2e-armor";
import type { EquipmentBonuses } from "@/lib/combat-stats";
import { computeAc } from "@/lib/combat-calc";
import { latinFileName } from "@/lib/translit";
import { formatAncestry } from "@/lib/ancestries";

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
  const types = character.speedTypes || "—";
  if (penalty === 0) return types;
  const armor = `${character.speed} фт − ${penalty} фт за броню`;
  return types === "—" ? armor : `${types}; ${armor}`;
}

export function exportCharacterPdf(character: Pf2eCharacter): string {
  const bonuses =
    (
      character as Pf2eCharacter & {
        _equipmentBonuses?: EquipmentBonuses;
      }
    )._equipmentBonuses ?? ZERO_BONUSES;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  // Без своего шрифта кириллица в PDF превращается в мусор.
  applyPdfFont(doc);

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let cursorY = margin;

  function addSectionTitle(title: string) {
    if (cursorY > 260) {
      doc.addPage();
      cursorY = margin;
    }
    doc.setFontSize(11);
    doc.setFont(PDF_FONT, "bold");
    doc.setTextColor(120, 50, 20);
    doc.text(title, margin, cursorY);
    cursorY += 5;
  }

  function addKeyValue(
    key: string,
    value: string | number,
    x: number,
    y: number
  ) {
    doc.setFontSize(7);
    doc.setFont(PDF_FONT, "bold");
    doc.setTextColor(100, 100, 100);
    doc.text(key, x, y);
    doc.setFont(PDF_FONT, "normal");
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(9);
    doc.text(String(value), x, y + 3.5);
  }

  // ── Header ──
  doc.setFontSize(18);
  doc.setFont(PDF_FONT, "bold");
  doc.setTextColor(120, 50, 20);
  doc.text("Second Edition — Лист персонажа", margin, cursorY);
  cursorY += 8;

  doc.setDrawColor(180, 130, 80);
  doc.setLineWidth(0.5);
  doc.line(margin, cursorY, pageWidth - margin, cursorY);
  cursorY += 5;

  const col = contentWidth / 6;
  addKeyValue("Имя", character.name, margin, cursorY);
  addKeyValue("Игрок", character.playerName, margin + col * 1, cursorY);
  addKeyValue("Народ", formatAncestry(character), margin + col * 2, cursorY);
  addKeyValue("Предыстория", character.background, margin + col * 3, cursorY);
  addKeyValue("Класс", character.characterClass, margin + col * 4, cursorY);
  addKeyValue("Размер", character.size, margin + col * 5, cursorY);
  cursorY += 8;

  addKeyValue("Мировоззрение", character.alignment, margin, cursorY);
  addKeyValue("Черты", character.traits, margin + col * 2, cursorY);
  addKeyValue("Божество", character.deity, margin + col * 4, cursorY);
  cursorY += 5;

  doc.setFontSize(10);
  doc.setFont(PDF_FONT, "bold");
  doc.setTextColor(60, 60, 60);
  doc.text(
    `Уровень: ${character.level}    Очки героя: ${character.heroPoints}`,
    margin,
    cursorY
  );
  cursorY += 8;

  // ── Abilities ──
  addSectionTitle("Характеристики");
  const abilities: [string, keyof Pf2eCharacter][] = [
    ["СИЛ", "strength"],
    ["ЛОВ", "dexterity"],
    ["ТЕЛ", "constitution"],
    ["ИНТ", "intelligence"],
    ["МУД", "wisdom"],
    ["ХАР", "charisma"],
  ];

  const abilityColW = contentWidth / 6;
  doc.setFontSize(8);
  abilities.forEach(([label, key], i) => {
    const x = margin + abilityColW * i;
    const val = character[key] as number;
    const mod = abilityMod(val);
    doc.setFont(PDF_FONT, "bold");
    doc.setTextColor(100, 100, 100);
    doc.text(label, x + 2, cursorY);
    doc.setFontSize(14);
    doc.setFont(PDF_FONT, "normal");
    doc.setTextColor(30, 30, 30);
    doc.text(`${val} (${formatMod(mod)})`, x + 2, cursorY + 6);
    doc.setFontSize(8);
  });
  cursorY += 12;

  doc.setFontSize(9);
  doc.setFont(PDF_FONT, "normal");
  doc.setTextColor(60, 60, 60);
  doc.text(`КС класса: ${character.classDc}`, margin, cursorY);
  cursorY += 6;

  // ── AC, Saves, HP ──
  addSectionTitle("КД, Спасброски и Здоровье");

  autoTable(doc, {
    styles: { font: PDF_FONT },
    startY: cursorY,
    margin: { left: margin, right: margin },
    tableWidth: contentWidth,
    theme: "grid",
    headStyles: {
      fillColor: [120, 50, 20],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
    },
    bodyStyles: { fontSize: 8 },
    head: [["Параметр", "Значение", "База / Детали"]],
    body: [
      [
        "КД (Класс Доспеха)",
        String(computeAc(character, bonuses.ac)),
        `${character.armorType}, щит: ${character.shield}${bonuses.ac > 0 ? `, руны: +${bonuses.ac}` : ""}`,
      ],
      [
        "Стойкость",
        formatMod(character.fortitude + bonuses.fortitude),
        `база ${formatMod(character.fortitudeBase)} | способн ${formatMod(character.fortitudeAbility)} | предм ${formatMod(character.fortitudeItem)} | врем ${formatMod(character.fortitudeTemp)}${bonuses.fortitude > 0 ? ` | руны +${bonuses.fortitude}` : ""}`,
      ],
      [
        "Реакция",
        formatMod(character.reflex + bonuses.reflex),
        `база ${formatMod(character.reflexBase)} | способн ${formatMod(character.reflexAbility)} | предм ${formatMod(character.reflexItem)} | врем ${formatMod(character.reflexTemp)}${bonuses.reflex > 0 ? ` | руны +${bonuses.reflex}` : ""}`,
      ],
      [
        "Воля",
        formatMod(character.will + bonuses.will),
        `база ${formatMod(character.willBase)} | способн ${formatMod(character.willAbility)} | предм ${formatMod(character.willItem)} | врем ${formatMod(character.willTemp)}${bonuses.will > 0 ? ` | руны +${bonuses.will}` : ""}`,
      ],
      [
        "ОЗ (Очки Здоровья)",
        `${character.hpCurrent} / ${character.hpMax}`,
        `врем: ${character.hpTemp} | умирание: ${character.dying} | ранен: ${character.wounded}`,
      ],
      [
        "Внимание",
        formatMod(character.perception),
        `чувства: ${character.senses}`,
      ],
      [
        "Инициатива",
        formatMod(character.initiative),
        "модификатор Ловкости + бонусы",
      ],
      [
        "Скорость",
        `${effectiveSpeed(character)} фт`,
        speedNote(character),
      ],
    ],
    columnStyles: {
      0: { cellWidth: contentWidth * 0.3 },
      1: { cellWidth: contentWidth * 0.2, halign: "center" },
      2: { cellWidth: contentWidth * 0.5 },
    },
  });
  cursorY = (doc as any).lastAutoTable.finalY + 5;

  // ── Resistances / Immunities / Conditions ──
  if (character.resistances || character.immunities || character.conditions) {
    addSectionTitle("Сопротивления, Иммунитеты, Состояния");
    const rows: string[][] = [];
    if (character.resistances)
      rows.push(["Сопротивления", character.resistances]);
    if (character.immunities) rows.push(["Иммунитеты", character.immunities]);
    if (character.conditions) rows.push(["Состояния", character.conditions]);

    autoTable(doc, {
    styles: { font: PDF_FONT },
      startY: cursorY,
      margin: { left: margin, right: margin },
      tableWidth: contentWidth,
      theme: "grid",
      headStyles: {
        fillColor: [120, 50, 20],
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: "bold",
      },
      bodyStyles: { fontSize: 8 },
      head: [["Тип", "Описание"]],
      body: rows,
      columnStyles: {
        0: { cellWidth: contentWidth * 0.3 },
        1: { cellWidth: contentWidth * 0.7 },
      },
    });
    cursorY = (doc as any).lastAutoTable.finalY + 5;
  }

  // ── Melee Attacks ──
  if (character.meleeAttacks.length > 0) {
    addSectionTitle("Атаки ближнего боя");
    const meleeBody = character.meleeAttacks.map((a: Pf2eAttack) => [
      a.name,
      formatMod(a.bonus + bonuses.meleeAttack),
      applyStrikingDice(a.damage, bonuses.meleeDamage),
      a.traits || "—",
    ]);
    autoTable(doc, {
    styles: { font: PDF_FONT },
      startY: cursorY,
      margin: { left: margin, right: margin },
      tableWidth: contentWidth,
      theme: "grid",
      headStyles: {
        fillColor: [120, 50, 20],
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: "bold",
      },
      bodyStyles: { fontSize: 8 },
      head: [["Оружие", "Бонус", "Урон", "Особенности"]],
      body: meleeBody,
      columnStyles: {
        0: { cellWidth: contentWidth * 0.35 },
        1: { cellWidth: contentWidth * 0.15, halign: "center" },
        2: { cellWidth: contentWidth * 0.25, halign: "center" },
        3: { cellWidth: contentWidth * 0.25 },
      },
    });
    cursorY = (doc as any).lastAutoTable.finalY + 5;
  }

  // ── Ranged Attacks ──
  if (character.rangedAttacks.length > 0) {
    addSectionTitle("Атаки дальнего боя");
    const rangedBody = character.rangedAttacks.map((a: Pf2eAttack) => [
      a.name,
      formatMod(a.bonus + bonuses.rangedAttack),
      applyStrikingDice(a.damage, bonuses.rangedDamage),
      a.traits || "—",
    ]);
    autoTable(doc, {
    styles: { font: PDF_FONT },
      startY: cursorY,
      margin: { left: margin, right: margin },
      tableWidth: contentWidth,
      theme: "grid",
      headStyles: {
        fillColor: [120, 50, 20],
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: "bold",
      },
      bodyStyles: { fontSize: 8 },
      head: [["Оружие", "Бонус", "Урон", "Особенности"]],
      body: rangedBody,
      columnStyles: {
        0: { cellWidth: contentWidth * 0.35 },
        1: { cellWidth: contentWidth * 0.15, halign: "center" },
        2: { cellWidth: contentWidth * 0.25, halign: "center" },
        3: { cellWidth: contentWidth * 0.25 },
      },
    });
    cursorY = (doc as any).lastAutoTable.finalY + 5;
  }

  // ── Weapon Proficiency ──
  if (character.weaponProficiency) {
    doc.setFontSize(9);
    doc.setFont(PDF_FONT, "normal");
    doc.setTextColor(60, 60, 60);
    doc.text(
      `Владение оружием: ${character.weaponProficiency}`,
      margin,
      cursorY
    );
    cursorY += 6;
  }

  // ── Skills ──
  if (character.skills.length > 0) {
    if (cursorY > 230) {
      doc.addPage();
      cursorY = margin;
    }
    addSectionTitle("Навыки");

    const skillBody = syncSkillModifiers(character).map((s: Pf2eSkill) => {
      return [
        s.name,
        formatMod(s.total),
        s.proficiencyLevel === "trained"
          ? "Изучено"
          : s.proficiencyLevel === "expert"
            ? "Эксперт"
            : s.proficiencyLevel === "master"
              ? "Мастер"
              : s.proficiencyLevel === "legendary"
                ? "Легенда"
                : "Неизучено",
        formatMod(s.ability),
        formatMod(s.item),
        formatMod(s.temp),
      ];
    });

    if (skillBody.length > 0) {
      autoTable(doc, {
    styles: { font: PDF_FONT },
        startY: cursorY,
        margin: { left: margin, right: margin },
        tableWidth: contentWidth,
        theme: "grid",
        headStyles: {
          fillColor: [120, 50, 20],
          textColor: [255, 255, 255],
          fontSize: 7,
          fontStyle: "bold",
        },
        bodyStyles: { fontSize: 7 },
        head: [["Навык", "Итог", "Владение", "Способн", "Предм", "Врем"]],
        body: skillBody,
        columnStyles: {
          0: { cellWidth: contentWidth * 0.3 },
          1: { cellWidth: contentWidth * 0.12, halign: "center" },
          2: { cellWidth: contentWidth * 0.2, halign: "center" },
          3: { cellWidth: contentWidth * 0.12, halign: "center" },
          4: { cellWidth: contentWidth * 0.12, halign: "center" },
          5: { cellWidth: contentWidth * 0.14, halign: "center" },
        },
      });
      cursorY = (doc as any).lastAutoTable.finalY + 5;
    }
  }

  // ── Languages ──
  if (character.languages) {
    doc.setFontSize(9);
    doc.setFont(PDF_FONT, "normal");
    doc.setTextColor(60, 60, 60);
    doc.text(`Языки: ${character.languages}`, margin, cursorY);
  }

  // ── Footer ──
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setFont(PDF_FONT, "normal");
    doc.setTextColor(150, 150, 150);
    doc.text(
      `Roll & Rune — ${character.name} — Сгенерировано ${new Date().toLocaleDateString("ru-RU")}`,
      margin,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(
      `Стр. ${i} из ${pageCount}`,
      pageWidth - margin,
      doc.internal.pageSize.getHeight() - 8,
      { align: "right" }
    );
  }

  // Имя латиницей: кириллица в имени загрузки теряется, и файл сохраняется
  // как «download» без расширения.
  const fileName = `personazh-${latinFileName(character.name, "bez-imeni")}.pdf`;
  doc.save(fileName);
  return fileName;
}
