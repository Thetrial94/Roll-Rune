/**
 * Область заклинания на карте.
 *
 * В книге область записана словами: «взрыв 20 футов», «конус 60 футов»,
 * «линия 120 футов». Держать это в голове и прикидывать на глаз, кого накроет,
 * — самое частое, на чём за столом спорят. Здесь строка разбирается в фигуру,
 * а фигура рисуется поверх сетки.
 *
 * Рисуется и фигура, и клетки под ней. Фигура показывает, куда навели, а
 * накрытые клетки отвечают на главный вопрос за столом — «я в области или
 * нет». Клетки долго не считались: для них нужно правило счёта расстояния по
 * диагонали, а правила по памяти в этом приложении не пишутся. Правило нашлось
 * (см. `areaCoverage` ниже, там же цитаты), и подсчёт появился.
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

/* ------------------------------------------------------------------ */
/* Клетки под областью                                                 */
/* ------------------------------------------------------------------ */

/**
 * Какие клетки накрывает область.
 *
 * Долго рисовалась только геометрия: круг и треугольник поверх сетки. Спор
 * «я в конусе или нет» она снимала наполовину — фишка на краю попадала в
 * фигуру пикселями, а по правилам считается не пиксель, а клетка. Для клеток
 * нужно правило счёта расстояния, и оно теперь есть:
 *
 * «The first square of diagonal movement you make in a turn counts as 5 feet,
 * but the second counts as 10 feet, and your count thereafter alternates
 * between the two» (Archives of Nethys, Diagonal Movement; legacy-копии у
 * страницы нет — ремастер её не менял).
 *
 * Формы взяты оттуда же, из раздела «Area»:
 * — «A burst effect issues forth in all directions from a single corner of a
 *   square» — поэтому взрыв ставится в угол сетки, а не в середину клетки;
 * — «An emanation issues forth from each side of your space» — эманация
 *   считается от клетки заклинателя, и его собственная клетка входит;
 * — «A cone shoots out from you in a quarter circle on the grid», а рядом
 *   разрешено: «You can use the diagrams on this page as common reference
 *   templates for areas, rather than measuring squares each time» — поэтому
 *   конус остаётся шаблоном-фигурой, и клетка считается накрытой, если её
 *   середина внутри;
 * — «A line ... affects each creature whose space it overlaps. Unless a line
 *   effect says otherwise, it is 5 feet wide» — линия берёт клетки, которые
 *   пересекает её полоса.
 */

export interface Cell {
  x: number;
  y: number;
}

/**
 * Расстояние по сетке в футах. Первая диагональ считается за одну клетку,
 * вторая — за две, дальше через одну.
 */
export function gridFeet(dx: number, dy: number, cellFeet = 5): number {
  const a = Math.abs(Math.round(dx));
  const b = Math.abs(Math.round(dy));
  const diagonals = Math.min(a, b);
  const straight = Math.max(a, b) - diagonals;
  const extra = Math.floor(diagonals / 2);
  return (straight + diagonals + extra) * cellFeet;
}

function inside(cols: number, rows: number, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < cols && y < rows;
}

/** Клетки взрыва: считаем от угла сетки, ближайшего к точке наводки. */
export function burstCells(
  origin: Point,
  feet: number,
  cellFeet: number,
  cols: number,
  rows: number,
): Cell[] {
  const per = cellFeet > 0 ? cellFeet : 5;
  const cx = Math.round(origin.x);
  const cy = Math.round(origin.y);
  const reach = Math.ceil(feet / per) + 1;
  const out: Cell[] = [];
  for (let x = cx - reach; x <= cx + reach; x += 1) {
    for (let y = cy - reach; y <= cy + reach; y += 1) {
      if (!inside(cols, rows, x, y)) continue;
      // Расстояние от угла до клетки: клетка, касающаяся угла, — первая.
      const dx = x >= cx ? x - cx + 1 : cx - x;
      const dy = y >= cy ? y - cy + 1 : cy - y;
      if (gridFeet(dx, dy, per) <= feet) out.push({ x, y });
    }
  }
  return out;
}

/** Клетки эманации: от клетки заклинателя, своя клетка входит. */
export function emanationCells(
  origin: Point,
  feet: number,
  cellFeet: number,
  cols: number,
  rows: number,
): Cell[] {
  const per = cellFeet > 0 ? cellFeet : 5;
  const sx = Math.floor(origin.x);
  const sy = Math.floor(origin.y);
  const reach = Math.ceil(feet / per) + 1;
  const out: Cell[] = [];
  for (let x = sx - reach; x <= sx + reach; x += 1) {
    for (let y = sy - reach; y <= sy + reach; y += 1) {
      if (!inside(cols, rows, x, y)) continue;
      if (gridFeet(x - sx, y - sy, per) <= feet) out.push({ x, y });
    }
  }
  return out;
}

/** Точка внутри многоугольника — обычный луч вправо. */
function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let is = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    const crosses = a.y > point.y !== b.y > point.y;
    if (!crosses) continue;
    const at = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (point.x < at) is = !is;
  }
  return is;
}

/** Клетки конуса: шаблон-фигура, накрытой считается клетка с серединой внутри. */
export function coneCells(
  origin: Point,
  towards: Point,
  feet: number,
  cellFeet: number,
  cols: number,
  rows: number,
): Cell[] {
  const per = cellFeet > 0 ? cellFeet : 5;
  const length = feet / per;
  const polygon = conePoints(origin, towards, length);
  const reach = Math.ceil(length) + 1;
  const out: Cell[] = [];
  const cx = Math.floor(origin.x);
  const cy = Math.floor(origin.y);
  for (let x = cx - reach; x <= cx + reach; x += 1) {
    for (let y = cy - reach; y <= cy + reach; y += 1) {
      if (!inside(cols, rows, x, y)) continue;
      if (pointInPolygon({ x: x + 0.5, y: y + 0.5 }, polygon)) out.push({ x, y });
    }
  }
  return out;
}

/** Расстояние от середины клетки до отрезка — в клетках. */
function distanceToSegment(point: Point, a: Point, b: Point): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len = vx * vx + vy * vy;
  if (len === 0) return Math.hypot(point.x - a.x, point.y - a.y);
  let t = ((point.x - a.x) * vx + (point.y - a.y) * vy) / len;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(point.x - (a.x + t * vx), point.y - (a.y + t * vy));
}

/** Клетки линии и стены: полоса шириной в клетку вдоль отрезка. */
export function lineCells(
  origin: Point,
  towards: Point,
  feet: number,
  cellFeet: number,
  cols: number,
  rows: number,
): Cell[] {
  const per = cellFeet > 0 ? cellFeet : 5;
  const length = feet / per;
  const end = lineEnd(origin, towards, length);
  const reach = Math.ceil(length) + 1;
  const cx = Math.floor(origin.x);
  const cy = Math.floor(origin.y);
  const out: Cell[] = [];
  for (let x = cx - reach; x <= cx + reach; x += 1) {
    for (let y = cy - reach; y <= cy + reach; y += 1) {
      if (!inside(cols, rows, x, y)) continue;
      // Полоса шириной в пять футов: середина клетки не дальше половины
      // клетки от осевой линии.
      if (distanceToSegment({ x: x + 0.5, y: y + 0.5 }, origin, end) <= 0.5) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

/** Клетки под любой областью: разводит формы по их правилам. */
export function areaCoverage(
  placed: { area: SpellArea; origin: Point; towards: Point },
  cellFeet: number,
  cols: number,
  rows: number,
): Cell[] {
  const { area, origin, towards } = placed;
  switch (area.shape) {
    case "burst":
    case "cylinder":
      return burstCells(origin, area.feet, cellFeet, cols, rows);
    case "emanation":
      return emanationCells(origin, area.feet, cellFeet, cols, rows);
    case "cone":
      return coneCells(origin, towards, area.feet, cellFeet, cols, rows);
    case "line":
    case "wall":
      return lineCells(origin, towards, area.feet, cellFeet, cols, rows);
    default:
      return [];
  }
}
