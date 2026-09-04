/**
 * Область заклинания на карте.
 *
 * В книге область записана словами: «взрыв 20 футов», «конус 60 футов»,
 * «линия 120 футов». Держать это в голове и прикидывать на глаз, кого накроет,
 * — самое частое, на чём за столом спорят. Здесь строка разбирается в фигуру,
 * а фигура рисуется поверх сетки.
 *
 * Рисуется именно геометрия — круг, треугольник, полоса, — а не подсветка
 * клеток. Клетки требуют правила счёта расстояния по диагонали, а правила по
 * памяти в этом приложении не пишутся: нужна страница. Как ruler фигура и так
 * отвечает на вопрос «дотянусь ли», не притворяясь точным подсчётом.
 */

export type AreaShape =
  | "burst"
  | "emanation"
  | "cone"
  | "line"
  | "cylinder"
  | "wall";

export interface SpellArea {
  shape: AreaShape;
  /** Размер в футах: радиус у взрыва и эманации, длина у конуса и линии. */
  feet: number;
}

export const AREA_LABEL: Record<AreaShape, string> = {
  burst: "Взрыв",
  emanation: "Эманация",
  cone: "Конус",
  line: "Линия",
  cylinder: "Цилиндр",
  wall: "Стена",
};

/** Фигуры, которым нужно направление: их тянут от точки, а не ставят в неё. */
export function needsDirection(shape: AreaShape): boolean {
  return shape === "cone" || shape === "line" || shape === "wall";
}

const SHAPE_WORDS: [RegExp, AreaShape][] = [
  [/взрыв/i, "burst"],
  [/эманаци/i, "emanation"],
  [/конус/i, "cone"],
  [/лини/i, "line"],
  [/цилиндр/i, "cylinder"],
  [/стена/i, "wall"],
];

/**
 * Разбирает книжную строку области. Возвращает null, если строки нет или в ней
 * не фигура, а что-то своё («до четырёх клеток 5 футов»): выдумывать за книгу
 * здесь нечего.
 */
export function parseSpellArea(text: string | undefined | null): SpellArea | null {
  if (!text) return null;
  let shape: AreaShape | null = null;
  for (const [re, value] of SHAPE_WORDS) {
    if (re.test(text)) {
      shape = value;
      break;
    }
  }
  if (!shape) return null;
  const feet = text.match(/(\d+)\s*фут/i);
  if (!feet) return null;
  const value = Number(feet[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  return { shape, feet: value };
}

/** Размер области в клетках поля. */
export function areaCells(area: SpellArea, cellFeet: number): number {
  const per = cellFeet > 0 ? cellFeet : 5;
  return area.feet / per;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Точки треугольника конуса. По книге конус — четверть круга от угла, но для
 * прицеливания достаточно равнобедренного треугольника той же длины: он
 * отвечает на вопрос «дотянусь ли и кого зацепит».
 */
export function conePoints(
  origin: Point,
  towards: Point,
  length: number
): Point[] {
  const dx = towards.x - origin.x;
  const dy = towards.y - origin.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const tip = { x: origin.x + ux * length, y: origin.y + uy * length };
  // Полуширина конуса на конце равна его длине: раствор в девяносто градусов.
  const half = length;
  const px = -uy * half;
  const py = ux * half;
  return [
    origin,
    { x: tip.x + px, y: tip.y + py },
    { x: tip.x - px, y: tip.y - py },
  ];
}

/** Конец линии заданной длины в сторону точки. */
export function lineEnd(origin: Point, towards: Point, length: number): Point {
  const dx = towards.x - origin.x;
  const dy = towards.y - origin.y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x: origin.x + (dx / len) * length,
    y: origin.y + (dy / len) * length,
  };
}

/** Подпись области для игрока: «Взрыв 20 футов (4 клетки)». */
export function areaLabel(area: SpellArea, cellFeet: number): string {
  const cells = areaCells(area, cellFeet);
  const rounded = Math.round(cells * 10) / 10;
  return `${AREA_LABEL[area.shape]} ${area.feet} футов (${rounded} кл.)`;
}
