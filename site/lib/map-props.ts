/**
 * Предметы на карте: бочки, столы, колонны, костры.
 *
 * Местность отвечает на вопрос «можно ли сюда пройти», предметы — на вопрос
 * «что здесь стоит». Пустая комната с полом и стенами читается как чертёж;
 * стоит поставить в неё стол, пару бочек и очаг — и это уже трактир, по
 * которому игроки понимают, где прятаться и что переворачивать.
 *
 * Предметы не меняют правил передвижения: труднопроходимость и препятствия
 * задаются местностью, и мешать эти два слоя нельзя — иначе мастер, поставив
 * бочку для красоты, нечаянно перекроет проход.
 *
 * Рисуются они теми же фигурами, что и клетки (lib/map-art.ts), поэтому
 * одинаково ложатся на экран и в выгрузку PNG.
 */

import { noise, shade, type Shape } from "@/lib/map-art";

export type PropKind =
  | "bar"
  | "barrel"
  | "crate"
  | "table"
  | "chair"
  | "chest"
  | "column"
  | "campfire"
  | "altar"
  | "statue"
  | "bookshelf"
  | "bed"
  | "well"
  | "tombstone"
  | "bones";

export interface MapProp {
  id: string;
  kind: PropKind;
  /** Клетка, в которой стоит предмет. */
  x: number;
  y: number;
}

export const PROP_LABEL: Record<PropKind, string> = {
  bar: "Стойка",
  barrel: "Бочка",
  crate: "Ящик",
  table: "Стол",
  chair: "Стул",
  chest: "Сундук",
  column: "Колонна",
  campfire: "Костёр",
  altar: "Алтарь",
  statue: "Статуя",
  bookshelf: "Шкаф",
  bed: "Кровать",
  well: "Колодец",
  tombstone: "Надгробие",
  bones: "Кости",
};

/** Порядок в панели: сначала то, что ставят чаще. */
export const PROP_ORDER: PropKind[] = [
  "bar",
  "barrel",
  "crate",
  "table",
  "chair",
  "chest",
  "bookshelf",
  "bed",
  "campfire",
  "column",
  "altar",
  "statue",
  "well",
  "tombstone",
  "bones",
];

const WOOD = "#8a6236";
const DARK_WOOD = "#5d4022";
const IRON = "#4b4f55";
const STONE = "#9a9186";
const CLOTH = "#9c5f4a";

/** Тень под предметом: одна на всех и с одной стороны, как и свет на карте. */
function shadow(r: number): Shape {
  return {
    kind: "ellipse",
    cx: 0.5 + r * 0.18,
    cy: 0.5 + r * 0.22,
    rx: r,
    ry: r * 0.85,
    fill: "#000000",
    alpha: 0.28,
  };
}

/**
 * Тень под прямоугольным предметом. Круглая тень под столом торчала серыми
 * ушами из-под углов — предмет квадратный, а тень от него овальная.
 */
function boxShadow(x: number, y: number, w: number, h: number): Shape {
  return {
    kind: "rect",
    x: x + 0.05,
    y: y + 0.06,
    w,
    h,
    fill: "#000000",
    alpha: 0.26,
  };
}

function plankLines(
  x0: number,
  y0: number,
  w: number,
  h: number,
  count: number,
  color: string,
  vertical: boolean,
): Shape[] {
  const out: Shape[] = [];
  for (let i = 1; i < count; i += 1) {
    const t = i / count;
    out.push(
      vertical
        ? { kind: "line", x1: x0 + w * t, y1: y0, x2: x0 + w * t, y2: y0 + h, stroke: color, width: 0.014, alpha: 0.8 }
        : { kind: "line", x1: x0, y1: y0 + h * t, x2: x0 + w, y2: y0 + h * t, stroke: color, width: 0.014, alpha: 0.8 },
    );
  }
  return out;
}

/** Бочка сверху: круг клёпок, два обруча и светлая крышка. */
function barrelArt(): Shape[] {
  return [
    shadow(0.34),
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.34, fill: IRON },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.31, fill: WOOD },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.25, fill: IRON },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.22, fill: shade(WOOD, 0.14) },
    ...plankLines(0.28, 0.28, 0.44, 0.44, 4, DARK_WOOD, true),
    { kind: "ellipse", cx: 0.42, cy: 0.4, rx: 0.09, ry: 0.06, fill: "#ffffff", alpha: 0.16 },
  ];
}

function crateArt(): Shape[] {
  return [
    boxShadow(0.16, 0.16, 0.68, 0.68),
    { kind: "rect", x: 0.16, y: 0.16, w: 0.68, h: 0.68, fill: DARK_WOOD },
    { kind: "rect", x: 0.19, y: 0.19, w: 0.62, h: 0.62, fill: WOOD },
    ...plankLines(0.19, 0.19, 0.62, 0.62, 4, DARK_WOOD, false),
    { kind: "rect", x: 0.19, y: 0.19, w: 0.62, h: 0.05, fill: IRON },
    { kind: "rect", x: 0.19, y: 0.76, w: 0.62, h: 0.05, fill: IRON },
  ];
}

/**
 * Барная стойка. Занимает клетку во всю ширину, поэтому соседние клетки
 * сливаются в сплошную стойку — ровно так её и ставят вдоль стены. Стол этого
 * не умеет: у него по краям остаётся зазор, и ряд столов читается как ряд
 * столов, а не как стойка. Раньше стойку в таверне так и «рисовали» столами.
 */
function barArt(): Shape[] {
  return [
    { kind: "rect", x: 0, y: 0.2, w: 1, h: 0.62, fill: "#000000", alpha: 0.16 },
    { kind: "rect", x: 0, y: 0.18, w: 1, h: 0.6, fill: DARK_WOOD },
    { kind: "rect", x: 0, y: 0.22, w: 1, h: 0.5, fill: WOOD },
    ...plankLines(0, 0.22, 1, 0.5, 3, DARK_WOOD, true),
    // Столешница со светлой кромкой: по ней видно, с какой стороны наливают.
    { kind: "rect", x: 0, y: 0.18, w: 1, h: 0.06, fill: shade(WOOD, 0.22) },
    { kind: "rect", x: 0, y: 0.72, w: 1, h: 0.06, fill: shade(WOOD, -0.22) },
  ];
}

function tableArt(): Shape[] {
  return [
    boxShadow(0.08, 0.22, 0.84, 0.56),
    { kind: "rect", x: 0.08, y: 0.22, w: 0.84, h: 0.56, fill: DARK_WOOD },
    { kind: "rect", x: 0.1, y: 0.24, w: 0.8, h: 0.52, fill: WOOD },
    ...plankLines(0.1, 0.24, 0.8, 0.52, 4, DARK_WOOD, false),
    { kind: "rect", x: 0.1, y: 0.24, w: 0.8, h: 0.03, fill: "#ffffff", alpha: 0.2 },
  ];
}

function chairArt(): Shape[] {
  return [
    boxShadow(0.3, 0.3, 0.4, 0.4),
    { kind: "rect", x: 0.3, y: 0.3, w: 0.4, h: 0.4, fill: WOOD },
    { kind: "rect", x: 0.3, y: 0.3, w: 0.4, h: 0.1, fill: DARK_WOOD },
    ...plankLines(0.3, 0.4, 0.4, 0.3, 3, DARK_WOOD, true),
  ];
}

function chestArt(): Shape[] {
  return [
    boxShadow(0.18, 0.28, 0.64, 0.44),
    { kind: "rect", x: 0.18, y: 0.28, w: 0.64, h: 0.44, fill: DARK_WOOD },
    { kind: "rect", x: 0.2, y: 0.3, w: 0.6, h: 0.4, fill: WOOD },
    { kind: "rect", x: 0.2, y: 0.46, w: 0.6, h: 0.08, fill: IRON },
    { kind: "rect", x: 0.45, y: 0.42, w: 0.1, h: 0.16, fill: "#c8a24a" },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.02, fill: "#3a2f1e" },
  ];
}

function columnArt(): Shape[] {
  return [
    shadow(0.32),
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.32, fill: shade(STONE, -0.3) },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.28, fill: STONE },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.2, fill: shade(STONE, 0.12) },
    // Желобки по кругу: без них колонна читается серым шаром.
    ...Array.from({ length: 8 }, (_, i) => {
      const angle = (i / 8) * Math.PI * 2;
      return {
        kind: "line" as const,
        x1: 0.5 + Math.cos(angle) * 0.2,
        y1: 0.5 + Math.sin(angle) * 0.2,
        x2: 0.5 + Math.cos(angle) * 0.28,
        y2: 0.5 + Math.sin(angle) * 0.28,
        stroke: shade(STONE, -0.28),
        width: 0.022,
        alpha: 0.85,
      };
    }),
    { kind: "ellipse", cx: 0.42, cy: 0.42, rx: 0.08, ry: 0.06, fill: "#ffffff", alpha: 0.2 },
  ];
}

function campfireArt(x: number, y: number): Shape[] {
  const out: Shape[] = [shadow(0.3)];
  // Кольцо камней.
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + noise(x, y, 7) * 0.4;
    out.push({
      kind: "circle",
      cx: 0.5 + Math.cos(angle) * 0.3,
      cy: 0.5 + Math.sin(angle) * 0.3,
      r: 0.07,
      fill: i % 2 ? STONE : shade(STONE, -0.18),
    });
  }
  // Поленья крест-накрест и огонь.
  out.push({ kind: "rect", x: 0.28, y: 0.46, w: 0.44, h: 0.08, fill: DARK_WOOD });
  out.push({ kind: "rect", x: 0.46, y: 0.28, w: 0.08, h: 0.44, fill: shade(DARK_WOOD, 0.1) });
  out.push({ kind: "circle", cx: 0.5, cy: 0.5, r: 0.14, fill: "#c0431c", alpha: 0.9 });
  out.push({ kind: "circle", cx: 0.5, cy: 0.5, r: 0.09, fill: "#f08a2a" });
  out.push({ kind: "circle", cx: 0.5, cy: 0.5, r: 0.045, fill: "#ffd978" });
  return out;
}

function altarArt(): Shape[] {
  return [
    boxShadow(0.14, 0.26, 0.72, 0.48),
    { kind: "rect", x: 0.14, y: 0.26, w: 0.72, h: 0.48, fill: shade(STONE, -0.3) },
    { kind: "rect", x: 0.17, y: 0.29, w: 0.66, h: 0.42, fill: STONE },
    { kind: "rect", x: 0.24, y: 0.36, w: 0.52, h: 0.28, fill: shade(STONE, -0.12) },
    { kind: "line", x1: 0.5, y1: 0.39, x2: 0.5, y2: 0.61, stroke: "#7fb3c8", width: 0.02, alpha: 0.8 },
    { kind: "line", x1: 0.4, y1: 0.5, x2: 0.6, y2: 0.5, stroke: "#7fb3c8", width: 0.02, alpha: 0.8 },
  ];
}

/** Статуя сверху: плечи и голова на круглом постаменте. */
function statueArt(): Shape[] {
  return [
    shadow(0.3),
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.3, fill: shade(STONE, -0.32) },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.26, fill: shade(STONE, -0.12) },
    { kind: "ellipse", cx: 0.5, cy: 0.54, rx: 0.2, ry: 0.12, fill: STONE },
    // Руки вдоль тела: сверху фигура узнаётся по плечам, а не по голове.
    { kind: "ellipse", cx: 0.31, cy: 0.55, rx: 0.06, ry: 0.09, fill: shade(STONE, -0.08) },
    { kind: "ellipse", cx: 0.69, cy: 0.55, rx: 0.06, ry: 0.09, fill: shade(STONE, -0.08) },
    { kind: "circle", cx: 0.5, cy: 0.44, r: 0.11, fill: shade(STONE, 0.16) },
    { kind: "ellipse", cx: 0.45, cy: 0.41, rx: 0.04, ry: 0.03, fill: "#ffffff", alpha: 0.25 },
  ];
}

function bookshelfArt(x: number, y: number): Shape[] {
  const out: Shape[] = [
    boxShadow(0.08, 0.3, 0.84, 0.4),
    { kind: "rect", x: 0.08, y: 0.3, w: 0.84, h: 0.4, fill: DARK_WOOD },
    { kind: "rect", x: 0.1, y: 0.32, w: 0.8, h: 0.36, fill: shade(DARK_WOOD, 0.1) },
  ];
  const colors = ["#8c3a32", "#3f5a7a", "#6a6a3c", "#7a4a6a", "#4a6a52"];
  let cx = 0.12;
  let i = 0;
  while (cx < 0.86) {
    const w = 0.02 + noise(x, y, 11 + i * 5) * 0.03;
    out.push({
      kind: "rect",
      x: cx,
      y: 0.34,
      w,
      h: 0.32,
      fill: colors[i % colors.length],
    });
    cx += w + 0.008;
    i += 1;
  }
  return out;
}

function bedArt(): Shape[] {
  return [
    boxShadow(0.16, 0.1, 0.68, 0.8),
    { kind: "rect", x: 0.16, y: 0.1, w: 0.68, h: 0.8, fill: DARK_WOOD },
    { kind: "rect", x: 0.19, y: 0.13, w: 0.62, h: 0.74, fill: "#c9bfa6" },
    { kind: "rect", x: 0.19, y: 0.38, w: 0.62, h: 0.49, fill: CLOTH },
    { kind: "rect", x: 0.24, y: 0.16, w: 0.52, h: 0.18, fill: "#efe7d4" },
    { kind: "line", x1: 0.19, y1: 0.55, x2: 0.81, y2: 0.55, stroke: shade(CLOTH, -0.2), width: 0.02, alpha: 0.7 },
  ];
}

function wellArt(): Shape[] {
  return [
    shadow(0.36),
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.36, fill: shade(STONE, -0.34) },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.32, fill: STONE },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.22, fill: "#20303a" },
    { kind: "circle", cx: 0.5, cy: 0.5, r: 0.17, fill: "#0e1a22" },
    { kind: "rect", x: 0.46, y: 0.08, w: 0.08, h: 0.84, fill: WOOD, alpha: 0.95 },
    { kind: "ellipse", cx: 0.44, cy: 0.44, rx: 0.05, ry: 0.03, fill: "#9fd6e6", alpha: 0.35 },
  ];
}

function tombstoneArt(x: number, y: number): Shape[] {
  return [
    boxShadow(0.34, 0.26, 0.32, 0.34),
    { kind: "ellipse", cx: 0.5, cy: 0.6, rx: 0.34, ry: 0.26, fill: "#6a5a45", alpha: 0.55 },
    { kind: "rect", x: 0.34, y: 0.26, w: 0.32, h: 0.34, fill: shade(STONE, -0.28) },
    { kind: "rect", x: 0.36, y: 0.28, w: 0.28, h: 0.3, fill: STONE },
    { kind: "circle", cx: 0.5, cy: 0.3, r: 0.14, fill: STONE },
    { kind: "line", x1: 0.5, y1: 0.34, x2: 0.5, y2: 0.52, stroke: shade(STONE, -0.35), width: 0.02, alpha: 0.8 },
    { kind: "line", x1: 0.43, y1: 0.4, x2: 0.57, y2: 0.4, stroke: shade(STONE, -0.35), width: 0.02, alpha: 0.8 },
    ...(noise(x, y, 13) > 0.5
      ? [{ kind: "circle" as const, cx: 0.28, cy: 0.72, r: 0.04, fill: "#5d7f4a", alpha: 0.8 }]
      : []),
  ];
}

function bonesArt(x: number, y: number): Shape[] {
  const bone = "#ded4bd";
  const out: Shape[] = [shadow(0.26)];
  for (let i = 0; i < 4; i += 1) {
    const s = 20 + i * 9;
    const bx = 0.25 + noise(x, y, s) * 0.5;
    const by = 0.3 + noise(x, y, s + 3) * 0.45;
    const angle = noise(x, y, s + 5) * Math.PI;
    const len = 0.1 + noise(x, y, s + 7) * 0.12;
    out.push({
      kind: "line",
      x1: bx - Math.cos(angle) * len,
      y1: by - Math.sin(angle) * len,
      x2: bx + Math.cos(angle) * len,
      y2: by + Math.sin(angle) * len,
      stroke: bone,
      width: 0.035,
      round: true,
    });
  }
  // Череп: голова и две глазницы.
  out.push({ kind: "circle", cx: 0.44, cy: 0.44, r: 0.11, fill: bone });
  out.push({ kind: "circle", cx: 0.4, cy: 0.42, r: 0.025, fill: "#3a3428" });
  out.push({ kind: "circle", cx: 0.49, cy: 0.42, r: 0.025, fill: "#3a3428" });
  return out;
}

/**
 * Рисунок предмета. Как и у клеток, зависит только от координат: предмет не
 * меняет вид при перерисовке и одинаков в выгрузке.
 */
export function propArt(kind: PropKind, x: number, y: number): Shape[] {
  switch (kind) {
    case "bar":
      return barArt();
    case "barrel":
      return barrelArt();
    case "crate":
      return crateArt();
    case "table":
      return tableArt();
    case "chair":
      return chairArt();
    case "chest":
      return chestArt();
    case "column":
      return columnArt();
    case "campfire":
      return campfireArt(x, y);
    case "altar":
      return altarArt();
    case "statue":
      return statueArt();
    case "bookshelf":
      return bookshelfArt(x, y);
    case "bed":
      return bedArt();
    case "well":
      return wellArt();
    case "tombstone":
      return tombstoneArt(x, y);
    case "bones":
      return bonesArt(x, y);
  }
}
