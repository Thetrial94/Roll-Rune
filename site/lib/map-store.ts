/**
 * Карты боя: сетка, фишки участников и хранение карт внутри кампании.
 *
 * Координаты фишек хранятся в КЛЕТКАХ, а не в пикселях: масштаб и размер окна
 * ни на что не влияют, поэтому одна и та же карта одинаково выглядит и на
 * ноутбуке мастера, и позже — в любом другом окне.
 *
 * Модуль чистый: разбор, операции над состоянием и persist через localStorage
 * с подпиской для useSyncExternalStore.
 */

export type TokenKind = "player" | "ally" | "foe" | "hazard" | "marker";

/** Размер существа по правилам — во сколько клеток вписан токен. */
export type TokenSize =
  | "tiny"
  | "small"
  | "medium"
  | "large"
  | "huge"
  | "gargantuan";

export const TOKEN_SIZE_CELLS: Record<TokenSize, number> = {
  tiny: 1,
  small: 1,
  medium: 1,
  large: 2,
  huge: 3,
  gargantuan: 4,
};

export const TOKEN_SIZE_LABEL: Record<TokenSize, string> = {
  tiny: "Крошечный",
  small: "Маленький",
  medium: "Средний",
  large: "Большой",
  huge: "Огромный",
  gargantuan: "Гигантский",
};

export const TOKEN_KIND_LABEL: Record<TokenKind, string> = {
  player: "Игрок",
  ally: "Союзник",
  foe: "Противник",
  hazard: "Опасность",
  marker: "Метка",
};

/** Значки фишек: подписи для выбора и символ, который рисуется на поле. */
export const TOKEN_ICONS: { key: string; glyph: string; label: string }[] = [
  { key: "sword", glyph: "\u2694", label: "Меч" },
  { key: "shield", glyph: "\u{1F6E1}", label: "Щит" },
  { key: "bow", glyph: "\u{1F3F9}", label: "Лук" },
  { key: "wand", glyph: "\u{1FA84}", label: "Магия" },
  { key: "skull", glyph: "\u{1F480}", label: "Нежить" },
  { key: "ghost", glyph: "\u{1F47B}", label: "Дух" },
  { key: "goblin", glyph: "\u{1F479}", label: "Гоблиноид" },
  { key: "orc", glyph: "\u{1F9CC}", label: "Орк" },
  { key: "beast", glyph: "\u{1F43A}", label: "Зверь" },
  { key: "spider", glyph: "\u{1F577}", label: "Паук" },
  { key: "snake", glyph: "\u{1F40D}", label: "Змея" },
  { key: "bat", glyph: "\u{1F987}", label: "Летучая тварь" },
  { key: "dragon", glyph: "\u{1F409}", label: "Дракон" },
  { key: "demon", glyph: "\u{1F47F}", label: "Демон" },
  { key: "golem", glyph: "\u{1F5FF}", label: "Голем" },
  { key: "fire", glyph: "\u{1F525}", label: "Огонь" },
  { key: "trap", glyph: "\u{1FA93}", label: "Ловушка" },
  { key: "eye", glyph: "\u{1F441}", label: "Наблюдатель" },
  { key: "crown", glyph: "\u{1F451}", label: "Главарь" },
  { key: "flag", glyph: "\u{1F6A9}", label: "Метка" },
];

export function tokenGlyph(icon: string | null | undefined): string | null {
  if (!icon) return null;
  return TOKEN_ICONS.find((i) => i.key === icon)?.glyph ?? null;
}

export interface MapToken {
  id: string;
  name: string;
  kind: TokenKind;
  size: TokenSize;
  /** Левый верхний угол фишки в клетках, от нуля. */
  x: number;
  y: number;
  /** Участник боя, из которого поставлена фишка (если ставили из трекера). */
  combatantId?: string | null;
  dead?: boolean;
  /** Ключ значка из TOKEN_ICONS. Без него на фишке первая буква имени. */
  icon?: string | null;
  /** Свой цвет фишки вместо цвета по виду. */
  color?: string | null;
  /** Своя картинка (data:URL), обрезанная и уменьшённая при загрузке. */
  avatar?: string | null;
  /**
   * Портрет из набора, что лежит в сборке (см. lib/token-art.ts). Хранится
   * ключом, а не картинкой: ключ весит десяток байт, поэтому уезжает и в
   * синхронизацию, и на стол игрокам, а файл берётся из сборки на месте.
   */
  art?: string | null;
  /** Хиты — мастер ведёт противников прямо на карте. */
  hp?: number;
  hpMax?: number;
  /** На каком этаже стоит фишка. Без указания — на первом. */
  level?: number;
}

/* ------------------------------------------------------------------ */
/* Местность                                                           */
/* ------------------------------------------------------------------ */

export type Terrain =
  | "floor"
  | "grass"
  | "sand"
  | "snow"
  | "water"
  | "forest"
  | "rubble"
  | "wall"
  | "door"
  | "doorOpen"
  | "window"
  | "lava"
  | "pit"
  // Добавлено вместе с рисованными клетками: тринадцати типов не хватало,
  // чтобы карта читалась без подписей. Дорога и мост задают направление
  // движения, кусты и деревья — укрытия, глубокая вода и болото отделяют
  // «намокнуть» от «плыть».
  | "road"
  | "bridge"
  | "stairs"
  | "spiral"
  | "deep"
  | "swamp"
  | "ice"
  | "bush"
  | "tree"
  // Дощатый пол: без него таверна, дом и трюм рисовались тем же камнем, что и
  // подземелье, и отличить их можно было только по мебели.
  | "plank"
  // Пустота: пола здесь нет вовсе. Нужна верхним этажам — сквозь неё видно
  // то, что снизу, поэтому башня на втором этаже стоит на своём дворе, а не
  // на сплошной плите.
  | "void";

/** Что стоит на границе клеток. */
export type WallKind = "wall" | "door" | "doorOpen" | "window";

export const WALL_LABEL: Record<WallKind, string> = {
  wall: "Стена",
  door: "Дверь закрыта",
  doorOpen: "Дверь открыта",
  window: "Окно",
};

export const WALL_ORDER: WallKind[] = ["wall", "door", "doorOpen", "window"];

export const WALL_NOTE: Record<WallKind, string> = {
  wall: "Перегородка по границе клеток: не занимает места",
  door: "Закрыта: нажмите по ней в режиме фишек, чтобы открыть",
  doorOpen: "Открыта: сквозь неё проходят и видят",
  window: "Пройти нельзя, видно насквозь",
};

export type WallSide = "h" | "v";

/** Ключ ребра: «h» — верхняя граница клетки, «v» — левая. */
export function wallKey(x: number, y: number, side: WallSide): string {
  return `${x},${y},${side}`;
}

export interface TerrainDef {
  label: string;
  /** Цвет заливки клетки. */
  fill: string;
  /** Труднопроходимая: каждая клетка стоит двух. */
  difficult?: boolean;
  /** Через клетку нельзя пройти. */
  blocks?: boolean;
  /** Клетка перекрывает обзор: за ней ничего не видно. */
  blocksSight?: boolean;
  /** Короткая подсказка для мастера. */
  note?: string;
}

export const TERRAIN: Record<Terrain, TerrainDef> = {
  void: {
    label: "Пусто",
    fill: "#1d1a16",
    blocks: true,
    note: "Пола нет: на верхнем этаже сквозь пустоту виден нижний",
  },
  floor: { label: "Каменный пол", fill: "#d8cbb6" },
  plank: {
    label: "Дощатый пол",
    fill: "#a97c4c",
    note: "Дерево: жильё, таверна, палуба",
  },
  grass: { label: "Трава", fill: "#8fae6a" },
  sand: { label: "Песок", fill: "#e3d3a3" },
  snow: { label: "Снег", fill: "#e8eef2" },
  water: {
    label: "Вода",
    fill: "#6f9fc4",
    difficult: true,
    note: "Мелководье: труднопроходимо, глубже — плавание",
  },
  forest: {
    label: "Лес",
    fill: "#5d7f4a",
    difficult: true,
    note: "Заросли: труднопроходимо, даёт укрытие",
  },
  rubble: {
    label: "Обломки",
    fill: "#9c8f7d",
    difficult: true,
    note: "Труднопроходимо",
  },
  wall: {
    label: "Скала",
    fill: "#4a4038",
    blocks: true,
    blocksSight: true,
    note: "Сплошная порода: занимает клетку целиком. Для домов берите стену по границе",
  },
  door: {
    label: "Дверь закрыта",
    fill: "#8a5a2b",
    blocks: true,
    blocksSight: true,
    note: "Закрыта: нажмите по ней на карте, чтобы открыть",
  },
  doorOpen: {
    label: "Дверь открыта",
    fill: "#d3a05e",
    note: "Открыта: сквозь неё проходят и видят",
  },
  window: {
    label: "Окно",
    fill: "#9fc6d8",
    blocks: true,
    note: "Пройти нельзя, но видно насквозь",
  },
  lava: {
    label: "Лава",
    fill: "#c04a1e",
    difficult: true,
    note: "Опасная местность: урон при входе",
  },
  pit: {
    label: "Яма",
    fill: "#2f2a26",
    blocks: true,
    note: "Провал: падение и урон",
  },
  road: {
    label: "Дорога",
    fill: "#a3907a",
    note: "Утоптанный путь: идётся обычно",
  },
  bridge: {
    label: "Мост",
    fill: "#9a7448",
    note: "Настил над водой или провалом",
  },
  stairs: {
    label: "Лестница",
    fill: "#c0b4a2",
    note: "Прямой марш: нажмите по нему в режиме фишек, чтобы сменить этаж",
  },
  spiral: {
    label: "Винтовая лестница",
    fill: "#b9ac97",
    note: "Занимает одну клетку: нажмите по ней, чтобы сменить этаж",
  },
  deep: {
    label: "Глубокая вода",
    fill: "#3f6f95",
    difficult: true,
    note: "Здесь плавают: проверка Атлетики",
  },
  swamp: {
    label: "Болото",
    fill: "#6f7a4a",
    difficult: true,
    note: "Топь: труднопроходимо",
  },
  ice: {
    label: "Лёд",
    fill: "#cfe6f2",
    difficult: true,
    note: "Скользко: труднопроходимо, возможна Акробатика",
  },
  bush: {
    label: "Кусты",
    fill: "#6f9152",
    difficult: true,
    note: "Заросли: труднопроходимо, лёгкое укрытие",
  },
  tree: {
    label: "Дерево",
    fill: "#4d6b3c",
    blocks: true,
    note: "Ствол занимает клетку и даёт укрытие",
  },
};

/**
 * Порядок кистей на панели: сгруппирован по смыслу, а не по алфавиту, —
 * поверхности, вода и лёд, зелень, постройки, опасности.
 */
export const TERRAIN_ORDER: Terrain[] = [
  "void",
  "floor",
  "plank",
  "grass",
  "sand",
  "snow",
  "road",
  "stairs",
  "spiral",
  "water",
  "deep",
  "swamp",
  "ice",
  "bridge",
  "grass",
  "forest",
  "bush",
  "tree",
  "rubble",
  "wall",
  "lava",
  "pit",
].filter((type, index, all) => all.indexOf(type) === index) as Terrain[];

import { PROP_LABEL, type MapProp, type PropKind } from "@/lib/map-props";
import { touch } from "@/lib/sync-client";

export type { MapProp, PropKind } from "@/lib/map-props";

let propCounter = 0;

export function newPropId(): string {
  propCounter += 1;
  return `prop-${Date.now().toString(36)}-${propCounter}`;
}

/**
 * Поставить предмет. В одной клетке он один: карта боя мелкая, и стол поверх
 * бочки читался бы кашей, а мастеру пришлось бы гадать, что он сейчас снял.
 */
export function addProp(
  state: MapsState,
  id: string,
  kind: PropKind,
  x: number,
  y: number,
): MapsState {
  return mapLevel(state, id, (level, map) => {
    if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) return level;
    const rest = level.props.filter((p) => p.x !== x || p.y !== y);
    return { ...level, props: [...rest, { id: newPropId(), kind, x, y }] };
  });
}

/** Убрать предмет из клетки. */
export function removeProp(state: MapsState, id: string, x: number, y: number): MapsState {
  return mapLevel(state, id, (level) => {
    const props = level.props.filter((p) => p.x !== x || p.y !== y);
    return props.length === level.props.length ? level : { ...level, props };
  });
}

/** Что стоит в клетке, если стоит. */
export function propAt(map: BattleMap, x: number, y: number): MapProp | null {
  return activeLevel(map).props.find((p) => p.x === x && p.y === y) ?? null;
}

export function clearProps(state: MapsState, id: string): MapsState {
  return mapLevel(state, id, (level) =>
    level.props.length === 0 ? level : { ...level, props: [] },
  );
}

/* ------------------------------------------------------------------ */
/* Этажи                                                               */
/* ------------------------------------------------------------------ */

/** Больше десятка этажей на одной карте — это уже не здание, а недоразумение. */
export const MAX_LEVELS = 12;

/** Этаж, который сейчас открыт. Если индекс сбился — первый. */
export function activeLevel(map: BattleMap): MapLevel {
  return map.levels[map.level] ?? map.levels[0];
}

/** Этаж по номеру, если он есть. */
export function levelAt(map: BattleMap, index: number): MapLevel | null {
  return map.levels[index] ?? null;
}

export function levelCount(map: BattleMap): number {
  return map.levels.length;
}

export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

/**
 * Один этаж карты: всё, что относится к уровню, и ничего общего с картой.
 *
 * Размер поля, подложка и фишки живут на карте целиком — иначе при переходе
 * на второй этаж пришлось бы заново обмерять здание и переставлять отряд.
 */
export interface MapLevel {
  /** Название для переключателя: «Первый этаж», «Подвал», «Башня». */
  name: string;
  /**
   * Местность по клеткам: ключ «x,y» → тип. Хранится разреженно, обычный пол
   * не записывается — так карта 60×60 занимает считаные килобайты.
   */
  terrain: Record<string, Terrain>;
  /** Общий фон этажа, когда клетка ничем не закрашена. */
  baseTerrain: Terrain;
  /**
   * Стены по границам клеток: перегородки домов, двери и окна.
   *
   * Клетка целиком под стену уходить не должна. Стена дома — это ладонь
   * камня, а клетка — пять футов: комната три на три превращалась в один
   * шаг посередине, а сам дом выглядел крепостью. Поэтому построенные стены
   * живут на рёбрах между клетками и места не занимают.
   *
   * Ключ: «x,y,h» — верхняя граница клетки, «x,y,v» — левая. Каждое ребро
   * записано ровно один раз, поэтому у соседних клеток общая стена одна.
   */
  walls: Record<string, WallKind>;
  /**
   * Предметы обстановки: бочки, столы, колонны. Отдельно от местности, потому
   * что не меняют правил передвижения — мастер ставит их для вида, и бочка не
   * должна нечаянно перекрыть проход.
   */
  props: MapProp[];
  /**
   * Туман войны: по символу на клетку, «1» — скрыта, «0» — открыта, порядок
   * построчный. Строкой, а не списком ключей: поле 60×60 занимает 3,6 КБ
   * вместо десятков. Пустая строка означает, что скрытого нет вовсе.
   */
  fog: string;
}

export function emptyLevel(name: string, baseTerrain: Terrain = "floor"): MapLevel {
  return { name, terrain: {}, baseTerrain, walls: {}, props: [], fog: "" };
}

export interface BattleMap {
  id: string;
  campaignId: string | null;
  name: string;
  cols: number;
  rows: number;
  /** Сторона клетки в футах: по умолчанию пять, как в правилах. */
  cellFeet: number;
  /**
   * Этажи. Башня, подвал и первый этаж — это одна карта: у них общий размер
   * и общий набор фишек, но своя местность, свои стены и свой туман. Мастер
   * переключается между ними, а не заводит три карты и не гадает, какая из
   * них к чему относится.
   *
   * Этаж всегда есть хотя бы один: у карты без башен это просто «Этаж 1».
   */
  levels: MapLevel[];
  /** Какой этаж сейчас открыт. */
  level: number;
  /** Подложка под сеткой: своя картинка карты. */
  background: MapBackground | null;
  tokens: MapToken[];
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Туман войны                                                         */
/* ------------------------------------------------------------------ */

function fogIndex(map: BattleMap, x: number, y: number): number {
  return y * map.cols + x;
}

/** Скрыта ли клетка туманом. */
export function isHidden(map: BattleMap, x: number, y: number): boolean {
  const fog = activeLevel(map).fog;
  if (!fog) return false;
  return fog.charAt(fogIndex(map, x, y)) === "1";
}

export function fogCount(map: BattleMap): number {
  let count = 0;
  for (const ch of activeLevel(map).fog) if (ch === "1") count++;
  return count;
}

/** Строка тумана нужной длины: короткую дополняем открытыми клетками. */
function fogChars(map: BattleMap): string[] {
  const size = map.cols * map.rows;
  const chars = new Array<string>(size);
  for (let i = 0; i < size; i++)
    chars[i] = activeLevel(map).fog.charAt(i) === "1" ? "1" : "0";
  return chars;
}

function fogFromChars(chars: string[]): string {
  return chars.includes("1") ? chars.join("") : "";
}

/** Тип местности в клетке с учётом общего фона. */
export function terrainAt(map: BattleMap, x: number, y: number): Terrain {
  const level = activeLevel(map);
  return level.terrain[cellKey(x, y)] ?? level.baseTerrain;
}

export function isDifficult(map: BattleMap, x: number, y: number): boolean {
  return TERRAIN[terrainAt(map, x, y)].difficult === true;
}

export function isBlocked(map: BattleMap, x: number, y: number): boolean {
  return TERRAIN[terrainAt(map, x, y)].blocks === true;
}

/**
 * Куда поставить новую фишку.
 *
 * Раньше состав группы вставал в нижний ряд карты, а участники боя — в
 * верхний, и оба ряда почти всегда оказывались за краем видимой области:
 * мастер нажимал кнопку и не видел ровно ничего. Теперь фишки встают вокруг
 * середины — там, где мастер и смотрит, — раскручиваясь спиралью, чтобы не
 * сесть друг на друга.
 */
export function freeSpot(map: BattleMap, index: number): { x: number; y: number } {
  const cx = Math.floor(map.cols / 2);
  const cy = Math.floor(map.rows / 2);
  // Порядок обхода: сама середина, затем кольца вокруг неё.
  const ring = Math.ceil((Math.sqrt(index + 1) - 1) / 2);
  let seen = -1;
  for (let r = 0; r <= ring + 1; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (r > 0 && Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) continue;
        if (isBlocked(map, x, y)) continue;
        if (map.tokens.some((t) => t.x === x && t.y === y)) continue;
        seen += 1;
        if (seen === index) return { x, y };
      }
    }
  }
  return { x: cx, y: cy };
}

/** Перекрывает ли клетка обзор: сквозь окно и открытую дверь видно. */
export function blocksSight(map: BattleMap, x: number, y: number): boolean {
  return TERRAIN[terrainAt(map, x, y)].blocksSight === true;
}

/** Лестница — прямой марш или винтовая. По ней меняют этаж. */
export function isStairs(type: Terrain): boolean {
  return type === "stairs" || type === "spiral";
}

/** Двери переключаются нажатием прямо на карте. */
export function isDoor(type: Terrain): boolean {
  return type === "door" || type === "doorOpen";
}

/* ------------------------------------------------------------------ */
/* Стены по границам клеток                                            */
/* ------------------------------------------------------------------ */

/** Что стоит на ребре, если стоит. */
export function wallAt(
  map: BattleMap,
  x: number,
  y: number,
  side: WallSide,
): WallKind | null {
  return activeLevel(map).walls[wallKey(x, y, side)] ?? null;
}

/**
 * Ребро между двумя соседними клетками. Каждое ребро принадлежит одной
 * клетке — верхней или левой из пары, — поэтому общая стена соседей одна,
 * и снять её можно с любой стороны.
 */
export function edgeBetween(
  x: number,
  y: number,
  toX: number,
  toY: number,
): { x: number; y: number; side: WallSide } | null {
  if (toX === x + 1 && toY === y) return { x: x + 1, y, side: "v" };
  if (toX === x - 1 && toY === y) return { x, y, side: "v" };
  if (toY === y + 1 && toX === x) return { x, y: y + 1, side: "h" };
  if (toY === y - 1 && toX === x) return { x, y, side: "h" };
  return null;
}

/** Что стоит между двумя соседними клетками. */
export function wallBetween(
  map: BattleMap,
  x: number,
  y: number,
  toX: number,
  toY: number,
): WallKind | null {
  const edge = edgeBetween(x, y, toX, toY);
  return edge ? wallAt(map, edge.x, edge.y, edge.side) : null;
}

/** Можно ли шагнуть из клетки в соседнюю: мешают стена, дверь и окно. */
export function blocksStep(
  map: BattleMap,
  x: number,
  y: number,
  toX: number,
  toY: number,
): boolean {
  if (isBlocked(map, toX, toY)) return true;
  const wall = wallBetween(map, x, y, toX, toY);
  return wall === "wall" || wall === "door" || wall === "window";
}

/** Видно ли из клетки в соседнюю: сквозь окно и открытую дверь видно. */
export function blocksView(
  map: BattleMap,
  x: number,
  y: number,
  toX: number,
  toY: number,
): boolean {
  if (blocksSight(map, toX, toY)) return true;
  const wall = wallBetween(map, x, y, toX, toY);
  return wall === "wall" || wall === "door";
}

/**
 * Видно ли из одной клетки в другую.
 *
 * Луч идёт по клеткам ортогональными шагами — по одной оси за раз, — потому
 * что стены стоят на рёбрах, а между клетками по диагонали ребра нет: шагни
 * наискось, и луч прошёл бы сквозь угол комнаты. На каждом шаге спрашиваем
 * `blocksView`, так что глухая стена и закрытая дверь обрывают взгляд, а окно
 * и открытая дверь — нет.
 */
export function lineOfSight(
  map: BattleMap,
  from: { x: number; y: number },
  to: { x: number; y: number },
): boolean {
  let x = from.x;
  let y = from.y;
  const dx = Math.abs(to.x - x);
  const dy = Math.abs(to.y - y);
  const sx = to.x > x ? 1 : -1;
  const sy = to.y > y ? 1 : -1;
  let err = dx - dy;
  // Ограничитель на случай неожиданных входных данных: длиннее суммы катетов
  // честный путь по клеткам быть не может.
  let guard = dx + dy + 2;
  while ((x !== to.x || y !== to.y) && guard-- > 0) {
    const e2 = 2 * err;
    if (e2 > -dy && x !== to.x) {
      err -= dy;
      if (blocksView(map, x, y, x + sx, y)) return false;
      x += sx;
    }
    if (e2 < dx && y !== to.y) {
      err += dx;
      if (blocksView(map, x, y, x, y + sy)) return false;
      y += sy;
    }
  }
  return true;
}

/** Поставить или снять стену на ребре. */
export function setWall(
  state: MapsState,
  id: string,
  x: number,
  y: number,
  side: WallSide,
  kind: WallKind | null,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      if (x < 0 || y < 0) return level;
      if (side === "v" ? x > m.cols : x >= m.cols) return level;
      if (side === "h" ? y > m.rows : y >= m.rows) return level;
      const key = wallKey(x, y, side);
      if (level.walls[key] === kind) return level;
      const walls = { ...level.walls };
      if (kind === null) delete walls[key];
      else walls[key] = kind;
      return { ...level, walls };
    },
    now,
  );
}

/** Открыть или закрыть дверь на ребре. */
export function toggleWallDoor(
  state: MapsState,
  id: string,
  x: number,
  y: number,
  side: WallSide,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level) => {
      const key = wallKey(x, y, side);
      const kind = level.walls[key];
      if (kind !== "door" && kind !== "doorOpen") return level;
      return {
        ...level,
        walls: { ...level.walls, [key]: kind === "door" ? "doorOpen" : "door" },
      };
    },
    now,
  );
}

/**
 * Ближайшее к точке ребро клетки. Мастер целится мышью примерно, и по
 * положению внутри клетки понятно, какую из четырёх границ он имел в виду.
 * Доли клетки: 0 — левый верхний угол, 1 — правый нижний.
 */
export function nearestEdge(
  x: number,
  y: number,
  fx: number,
  fy: number,
): { x: number; y: number; side: WallSide } {
  const distances: [number, { x: number; y: number; side: WallSide }][] = [
    [fy, { x, y, side: "h" }],
    [1 - fy, { x, y: y + 1, side: "h" }],
    [fx, { x, y, side: "v" }],
    [1 - fx, { x: x + 1, y, side: "v" }],
  ];
  distances.sort((a, b) => a[0] - b[0]);
  return distances[0][1];
}

export interface MapBackground {
  /** Картинка как data:URL — уменьшенная при загрузке. */
  url: string;
  /** Масштаб относительно размера поля: 1 — ровно по сетке. */
  scale: number;
  /** Сдвиг в клетках, чтобы подогнать рисунок под сетку. */
  offsetX: number;
  offsetY: number;
  /** Прозрачность 0..1: сетку поверх подложки видно. */
  opacity: number;
}

export interface MapsState {
  maps: BattleMap[];
  /** Карта, открытая на экране сейчас. */
  currentId: string | null;
}

export const MAPS_KEY = "rnr-maps";

export const MIN_COLS = 5;
export const MIN_ROWS = 5;
export const MAX_COLS = 60;
export const MAX_ROWS = 60;
export const DEFAULT_COLS = 20;
export const DEFAULT_ROWS = 15;

export function emptyMapsState(): MapsState {
  return { maps: [], currentId: null };
}

function nowIso(): string {
  return new Date().toISOString();
}

export function newMapId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `map-${Math.floor(Math.random() * 1e12).toString(36)}`;
}

function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Сколько клеток занимает фишка по стороне. */
/**
 * Размер фишки по размеру существа.
 *
 * В PF2e размер — это признак статблока, и место на поле он занимает по
 * правилам: большое существо — два на два, огромное — три на три, громадное —
 * четыре на четыре. До сих пор фишка любого существа вставала в одну клетку, и
 * облачный великан на карте выглядел ровно как гоблин: расстояния, досягаемость
 * и площадные заклинания считались не по тем клеткам.
 *
 * Признак берётся из тех же `traits`, что показывает статблок, — второго места
 * для размера заводить не нужно.
 */
const SIZE_BY_TRAIT: Record<string, TokenSize> = {
  крошечный: "tiny",
  маленький: "small",
  средний: "medium",
  большой: "large",
  огромный: "huge",
  гигантский: "gargantuan",
};

export function tokenSizeForTraits(traits: string[] | undefined): TokenSize {
  for (const trait of traits ?? []) {
    const size = SIZE_BY_TRAIT[trait.toLowerCase()];
    if (size) return size;
  }
  // Размер не назван — считаем средним: так фишка вела себя и раньше.
  return "medium";
}

export function tokenCells(token: MapToken): number {
  return TOKEN_SIZE_CELLS[token.size] ?? 1;
}

/**
 * Держит фишку внутри поля: большой токен не должен свисать за край, а
 * отрицательных координат не бывает.
 */
export function clampToken(
  map: BattleMap,
  x: number,
  y: number,
  size: TokenSize,
) {
  const cells = TOKEN_SIZE_CELLS[size] ?? 1;
  return {
    x: Math.min(Math.max(0, Math.round(x)), Math.max(0, map.cols - cells)),
    y: Math.min(Math.max(0, Math.round(y)), Math.max(0, map.rows - cells)),
  };
}

/* ------------------------------------------------------------------ */
/* Заготовки местности под разные сценарии                             */
/* ------------------------------------------------------------------ */

/**
 * Детерминированный «шум» от координат: одна и та же заготовка на одном и том
 * же поле всегда даёт одну и ту же картинку. Обычный Math.random здесь не
 * годится — карта должна воспроизводиться и проверяться тестами.
 */
function noise(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1013904223) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface MapPreset {
  key: string;
  label: string;
  hint: string;
  /**
   * `random` — источник случайности построения. Каждое нажатие «Перестелить
   * местность» приходит со своим зерном, поэтому дороги, реки и дома встают
   * иначе; передав то же зерно, карту можно повторить (этим пользуются тесты).
   */
  build: (
    cols: number,
    rows: number,
    random: () => number,
  ) => {
    baseTerrain: Terrain;
    terrain: Record<string, Terrain>;
    /** Обстановка: заготовка ставит её сама, иначе комнаты выходят голыми. */
    props?: { kind: PropKind; x: number; y: number }[];
    /** Стены по границам клеток: дома и комнаты строятся из них. */
    walls?: Record<string, WallKind>;
  };
}

/**
 * Случайное число из зерна: заготовки должны получаться разными при каждом
 * применении, но повторяемыми внутри одного построения.
 */
export function seededRandom(seed: number): () => number {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

/** Зерно на одно построение: разное при каждом нажатии. */
export function mapSeed(): number {
  return Math.floor(Math.random() * 2147483646) + 1;
}

/** Целое из диапазона включительно. */
function randInt(random: () => number, min: number, max: number): number {
  if (max <= min) return min;
  return min + Math.floor(random() * (max - min + 1));
}

/** Случайный элемент списка. */
function pick<T>(random: () => number, list: readonly T[]): T {
  return list[Math.floor(random() * list.length)];
}

/**
 * Извилистая линия от края до края: возвращает для каждого шага координату
 * поперёк. Из неё делаются и река, и ручей, и дорога — прямая линия поперёк
 * карты выглядит чертежом, а не местностью.
 */
function meander(
  random: () => number,
  steps: number,
  start: number,
  min: number,
  max: number,
  wobble = 0.55,
): number[] {
  const out: number[] = [];
  let value = start;
  let drift = random() < 0.5 ? -1 : 1;
  for (let i = 0; i < steps; i += 1) {
    out.push(Math.max(min, Math.min(max, Math.round(value))));
    if (random() < 0.25) drift = -drift;
    value += random() < wobble ? drift * (random() < 0.3 ? 1 : 0.5) : 0;
    if (value < min) { value = min; drift = 1; }
    if (value > max) { value = max; drift = -1; }
  }
  return out;
}

function border(
  cells: Record<string, Terrain>,
  cols: number,
  rows: number,
  type: Terrain,
): void {
  for (let x = 0; x < cols; x++) {
    cells[cellKey(x, 0)] = type;
    cells[cellKey(x, rows - 1)] = type;
  }
  for (let y = 0; y < rows; y++) {
    cells[cellKey(0, y)] = type;
    cells[cellKey(cols - 1, y)] = type;
  }
}

export const MAP_PRESETS: MapPreset[] = [
  {
    key: "empty",
    label: "Чистое поле",
    hint: "Пустая сетка без местности",
    build: () => ({ baseTerrain: "floor", terrain: {} }),
  },
  {
    key: "dungeon",
    label: "Подземелье",
    hint: "Зал, разбитый перегородками с дверями; обломки, лужи, ямы",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      const walls: Record<string, WallKind> = {};
      // Скала снаружи — это скала, и она занимает клетку по праву: подземелье
      // вырублено в камне. А вот перегородки внутри — кладка, и раньше каждая
      // съедала полосу в полтора метра шириной, отнимая у зала целый ряд
      // клеток. Теперь они стоят на границах.
      border(cells, cols, rows, "wall");

      // Перегородки: одна-три, вертикальные и горизонтальные вперемешку, на
      // случайных отметках. Одна и та же стена посередине — это не подземелье,
      // а сложенный пополам лист.
      const partitions = randInt(random, 1, 3);
      const usedX: number[] = [];
      const usedY: number[] = [];
      let doors = 0;
      for (let i = 0; i < partitions; i += 1) {
        const vertical = random() < 0.6;
        if (vertical) {
          const x = randInt(random, 3, Math.max(3, cols - 3));
          if (usedX.some((v) => Math.abs(v - x) < 3)) continue;
          usedX.push(x);
          for (let y = 1; y < rows - 1; y += 1) {
            walls[wallKey(x, y, "v")] = "wall";
          }
          // Один-два проёма: дверь или пролом. Пролом — это обломки на полу и
          // снятая стена: пройти можно, но трудно.
          for (let d = 0; d < randInt(random, 1, 2); d += 1) {
            const y = randInt(random, 1, rows - 2);
            if (random() < 0.7) {
              walls[wallKey(x, y, "v")] = "door";
              doors += 1;
            } else {
              delete walls[wallKey(x, y, "v")];
              cells[cellKey(x, y)] = "rubble";
              cells[cellKey(x - 1, y)] = "rubble";
            }
          }
        } else {
          const y = randInt(random, 3, Math.max(3, rows - 3));
          if (usedY.some((v) => Math.abs(v - y) < 3)) continue;
          usedY.push(y);
          for (let x = 1; x < cols - 1; x += 1) {
            walls[wallKey(x, y, "h")] = "wall";
          }
          for (let d = 0; d < randInt(random, 1, 2); d += 1) {
            const x = randInt(random, 1, cols - 2);
            if (random() < 0.7) {
              walls[wallKey(x, y, "h")] = "door";
              doors += 1;
            } else {
              delete walls[wallKey(x, y, "h")];
              cells[cellKey(x, y)] = "rubble";
              cells[cellKey(x, y - 1)] = "rubble";
            }
          }
        }
      }
      // Дверь есть всегда: даже если все перегородки не встали, вход с торца.
      if (doors === 0) {
        walls[wallKey(randInt(random, 1, cols - 2), rows - 1, "h")] = "door";
      }

      // Мусор и сырость: плотность и рисунок свои у каждой карты.
      const ns = randInt(random, 1, 9999);
      const rubble = 0.86 + random() * 0.08;
      const wet = random() < 0.5;
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          if (cells[cellKey(x, y)]) continue;
          const n = noise(x, y, ns);
          if (n > rubble) cells[cellKey(x, y)] = "rubble";
          else if (wet && n < 0.04) cells[cellKey(x, y)] = "water";
          else if (!wet && n < 0.025) cells[cellKey(x, y)] = "pit";
        }
      }
      return { baseTerrain: "floor", terrain: cells, walls };
    },
  },
  {
    key: "cave",
    label: "Пещерный зал",
    hint: "Один просторный грот: неровные стены, россыпь камней, озерцо",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      border(cells, cols, rows, "wall");
      // Форма грота задаётся зерном шума и порогом: одна карта выходит тесной
      // с наростами по стенам, другая — открытым залом.
      const ns = randInt(random, 1, 9999);
      const wallCut = 0.74 + random() * 0.1;
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          const edge =
            Math.min(x, cols - 1 - x, y, rows - 1 - y) / Math.max(cols, rows);
          const n = noise(x, y, ns) + (0.25 - edge);
          if (n > wallCut) cells[cellKey(x, y)] = "wall";
          else if (n > wallCut - 0.1) cells[cellKey(x, y)] = "rubble";
        }
      }
      // Озёра пятнами в случайных местах, а не отдельными синими клетками.
      for (let i = 0; i < randInt(random, 1, 3); i += 1) {
        const px = randInt(random, 2, cols - 3);
        const py = randInt(random, 2, rows - 3);
        const radius = randInt(random, 1, 2);
        for (let dy = -radius; dy <= radius; dy += 1) {
          for (let dx = -radius; dx <= radius; dx += 1) {
            const x = px + dx;
            const y = py + dy;
            if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1) continue;
            if (cells[cellKey(x, y)] === "wall") continue;
            if (dx * dx + dy * dy > radius * radius + 1) continue;
            cells[cellKey(x, y)] = "water";
          }
        }
      }
      return { baseTerrain: "floor", terrain: cells };
    },
  },
  {
    key: "forest",
    label: "Лес",
    hint: "Заросли, ручей и поляна — каждый раз в новом месте",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      const ns = randInt(random, 1, 9999);
      const density = 0.62 + random() * 0.18;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const n = noise(x, y, ns);
          if (n > density + 0.12) cells[cellKey(x, y)] = "forest";
          else if (n > density) cells[cellKey(x, y)] = "bush";
        }
      }

      // Поляна: круг чистой травы, чтобы бою было где происходить.
      const gx = randInt(random, 3, Math.max(3, cols - 4));
      const gy = randInt(random, 3, Math.max(3, rows - 4));
      const gr = randInt(random, 2, 4);
      for (let dy = -gr; dy <= gr; dy += 1) {
        for (let dx = -gr; dx <= gr; dx += 1) {
          if (dx * dx + dy * dy > gr * gr) continue;
          const x = gx + dx;
          const y = gy + dy;
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          delete cells[cellKey(x, y)];
        }
      }

      // Ручей: течёт то сверху вниз, то поперёк, извивается и местами
      // разливается на две клетки.
      const vertical = random() < 0.6;
      const steps = vertical ? rows : cols;
      const limit = (vertical ? cols : rows) - 2;
      const line = meander(random, steps, randInt(random, 1, limit), 1, limit);
      line.forEach((v, i) => {
        const [x, y] = vertical ? [v, i] : [i, v];
        cells[cellKey(x, y)] = "water";
        if (random() < 0.4) {
          const [x2, y2] = vertical ? [v + 1, i] : [i, v + 1];
          if (x2 < cols && y2 < rows) cells[cellKey(x2, y2)] = "water";
        }
      });

      // Иногда через лес идёт тропа — она же путь отхода и линия подхода.
      if (random() < 0.5) {
        const path = meander(
          random,
          vertical ? cols : rows,
          randInt(random, 1, (vertical ? rows : cols) - 2),
          1,
          (vertical ? rows : cols) - 2,
        );
        path.forEach((v, i) => {
          const [x, y] = vertical ? [i, v] : [v, i];
          if (cells[cellKey(x, y)] === "water") return;
          cells[cellKey(x, y)] = "road";
        });
      }
      return { baseTerrain: "grass", terrain: cells };
    },
  },
  {
    key: "town",
    label: "Городская улица",
    hint: "Улицы и кварталы: перекрёсток, развилка или одна улица",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      const props: { kind: PropKind; x: number; y: number }[] = [];
      const walls: Record<string, WallKind> = {};

      // Улицы: перекрёсток, буква «Т» или одна улица вдоль карты. Позиции
      // смещены от центра, ширина — две-три клетки.
      const layout = pick(random, ["cross", "tee", "single"] as const);
      const roadX = randInt(random, 3, Math.max(3, cols - 4));
      const roadY = randInt(random, 3, Math.max(3, rows - 4));
      const halfW = random() < 0.4 ? 1 : 0;
      const hasVertical = layout !== "single" || random() < 0.5;
      const hasHorizontal = layout !== "single" || !hasVertical;
      // «Т»: поперечная улица упирается в продольную и дальше не идёт.
      const teeLimit = layout === "tee" ? roadY : rows;

      const roadCells = new Set<string>();
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const onV =
            hasVertical && Math.abs(x - roadX) <= halfW + 1 && y < teeLimit + 2;
          const onH = hasHorizontal && Math.abs(y - roadY) <= halfW + 1;
          if (onV || onH) {
            cells[cellKey(x, y)] = "road";
            roadCells.add(cellKey(x, y));
          }
        }
      }

      // Кварталы: дома вразнобой по свободным местам, разных размеров.
      const free = (x: number, y: number, w: number, h: number) => {
        for (let dy = -1; dy <= h; dy += 1) {
          for (let dx = -1; dx <= w; dx += 1) {
            const cx = x + dx;
            const cy = y + dy;
            if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
            if (cells[cellKey(cx, cy)]) return false;
          }
        }
        return true;
      };
      /*
       * Дома строятся стенами по границам клеток.
       *
       * Раньше стена была клеткой: домик три на три состоял из восьми клеток
       * камня и одной клетки пола, то есть внутрь помещался ровно один
       * человек, и то если протиснется. Стена в полтора метра толщиной — это
       * не дом, а склеп. Теперь все девять клеток внутри — пол, а стена стоит
       * на границе и места не занимает.
       */
      const placed: { x: number; y: number; w: number; h: number }[] = [];
      const attempts = Math.max(24, Math.floor((cols * rows) / 10));
      for (let i = 0; i < attempts && placed.length < 8; i += 1) {
        const w = randInt(random, 3, 6);
        const h = randInt(random, 3, 5);
        const x = randInt(random, 1, Math.max(1, cols - w - 1));
        const y = randInt(random, 1, Math.max(1, rows - h - 1));
        if (!free(x, y, w, h)) continue;
        placed.push({ x, y, w, h });
        for (let dx = 0; dx < w; dx += 1) {
          for (let dy = 0; dy < h; dy += 1) {
            cells[cellKey(x + dx, y + dy)] = "plank";
          }
        }
        for (let dx = 0; dx < w; dx += 1) {
          walls[wallKey(x + dx, y, "h")] = "wall";
          walls[wallKey(x + dx, y + h, "h")] = "wall";
        }
        for (let dy = 0; dy < h; dy += 1) {
          walls[wallKey(x, y + dy, "v")] = "wall";
          walls[wallKey(x + w, y + dy, "v")] = "wall";
        }

        // Дверь — в стене, ближайшей к улице; рядом с ней окно.
        const edges: { x: number; y: number; side: WallSide; ox: number; oy: number }[] = [];
        for (let dx = 0; dx < w; dx += 1) {
          edges.push({ x: x + dx, y, side: "h", ox: x + dx, oy: y - 1 });
          edges.push({ x: x + dx, y: y + h, side: "h", ox: x + dx, oy: y + h });
        }
        for (let dy = 0; dy < h; dy += 1) {
          edges.push({ x, y: y + dy, side: "v", ox: x - 1, oy: y + dy });
          edges.push({ x: x + w, y: y + dy, side: "v", ox: x + w, oy: y + dy });
        }
        const near = edges.filter((e) => roadCells.has(cellKey(e.ox, e.oy)));
        const door = near.length ? pick(random, near) : pick(random, edges);
        walls[wallKey(door.x, door.y, door.side)] = "door";
        for (const e of edges) {
          if (e === door) continue;
          if (random() < 0.22) walls[wallKey(e.x, e.y, e.side)] = "window";
        }

        // Обстановка внутри: пара предметов, чтобы дом не был пустой коробкой.
        for (let k = 0; k < randInt(random, 1, 3); k += 1) {
          const px = randInt(random, x, x + w - 1);
          const py = randInt(random, y, y + h - 1);
          if (props.some((p) => p.x === px && p.y === py)) continue;
          props.push({
            kind: pick(random, ["table", "chair", "barrel", "crate", "bed"]),
            x: px,
            y: py,
          });
        }
      }

      // Уличная мелочь: колодец, костёр, бочки у стен.
      const spot = () => {
        for (let i = 0; i < 20; i += 1) {
          const x = randInt(random, 0, cols - 1);
          const y = randInt(random, 0, rows - 1);
          const t = cells[cellKey(x, y)];
          if ((!t || t === "road") && !props.some((p) => p.x === x && p.y === y))
            return [x, y] as const;
        }
        return null;
      };
      const well = spot();
      if (well) props.push({ kind: "well", x: well[0], y: well[1] });
      for (let i = 0; i < randInt(random, 1, 3); i += 1) {
        const s = spot();
        if (s)
          props.push({
            kind: pick(random, ["barrel", "crate", "campfire"]),
            x: s[0],
            y: s[1],
          });
      }
      return { baseTerrain: "grass", terrain: cells, props, walls };
    },
  },
  {
    key: "tavern",
    label: "Таверна",
    hint: "Дом с общим залом, стойкой и комнатами; двор вокруг",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      const props: { kind: PropKind; x: number; y: number }[] = [];
      const walls: Record<string, WallKind> = {};

      /*
       * Таверна — это дом во дворе, а не зал во всю карту.
       *
       * Раньше заготовка обводила стеной весь лист и звала это таверной: на
       * поле двадцать на пятнадцать выходил зал тридцать на двадцать два
       * метра — размером со спортзал, — а в нём три-семь предметов вразнобой.
       * Масштаб не читался: огромный пустой камень и крошечные столики. Плюс
       * стена шла клетками «скалы», то есть в полтора метра толщиной.
       *
       * Теперь дом занимает середину, вокруг остаётся двор, стены стоят на
       * границах клеток, пол внутри дощатый, а мебель расставлена так, как её
       * ставят в трактире: стойка вдоль стены, очаг у стены, столы со стульями
       * вокруг.
       */
      // Размер и место дома гуляют: одинаковый прямоугольник посреди двора
      // выдаёт заготовку, а таверны бывают и тесные, и с размахом.
      const bw = Math.max(
        7,
        Math.min(cols - 4, Math.round(cols * 0.72) + randInt(random, -2, 2)),
      );
      const bh = Math.max(
        6,
        Math.min(rows - 4, Math.round(rows * 0.72) + randInt(random, -1, 1)),
      );
      const bx = Math.max(1, Math.min(cols - bw - 1, Math.floor((cols - bw) / 2) + randInt(random, -1, 1)));
      const by = Math.max(1, Math.min(rows - bh - 1, Math.floor((rows - bh) / 2) + randInt(random, -1, 1)));
      const inside = (x: number, y: number) =>
        x >= bx && x < bx + bw && y >= by && y < by + bh;

      // Двор и дорожка ко входу.
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          if (!inside(x, y)) cells[cellKey(x, y)] = "grass";
        }
      }

      // Пол дома — доски. Стены на границах места не занимают, поэтому все
      // клетки внутри проходимы.
      for (let y = by; y < by + bh; y += 1) {
        for (let x = bx; x < bx + bw; x += 1) cells[cellKey(x, y)] = "plank";
      }

      // Стены по контуру дома.
      for (let x = bx; x < bx + bw; x += 1) {
        walls[wallKey(x, by, "h")] = "wall";
        walls[wallKey(x, by + bh, "h")] = "wall";
      }
      for (let y = by; y < by + bh; y += 1) {
        walls[wallKey(bx, y, "v")] = "wall";
        walls[wallKey(bx + bw, y, "v")] = "wall";
      }

      // Задняя половина: кухня и комнаты для постояльцев. Полоса в две-три
      // клетки вдоль одной из сторон — так общий зал остаётся залом.
      const backDepth = bh >= 9 ? 3 : 2;
      const backTop = random() < 0.5;
      const backY = backTop ? by + backDepth : by + bh - backDepth;
      for (let x = bx; x < bx + bw; x += 1) {
        walls[wallKey(x, backY, "h")] = "wall";
      }
      // Две двери в заднюю половину: кухня и коридор к комнатам.
      const doorA = randInt(random, bx + 1, bx + Math.floor(bw / 2) - 1);
      const doorB = randInt(random, bx + Math.floor(bw / 2) + 1, bx + bw - 2);
      walls[wallKey(doorA, backY, "h")] = "door";
      walls[wallKey(doorB, backY, "h")] = "door";

      // Перегородки между комнатами задней половины.
      const roomCuts = bw >= 12 ? 2 : 1;
      const backTopY = backTop ? by : backY;
      for (let i = 1; i <= roomCuts; i += 1) {
        const x = bx + Math.round((bw * i) / (roomCuts + 1));
        for (let y = backTopY; y < backTopY + backDepth; y += 1) {
          walls[wallKey(x, y, "v")] = "wall";
        }
      }

      // Вход с улицы — в стене общего зала, напротив задней половины.
      const entryY = backTop ? by + bh : by;
      const entryX = randInt(random, bx + 1, bx + bw - 2);
      walls[wallKey(entryX, entryY, "h")] = "door";
      // Дорожка от входа к краю карты.
      const pathDir = backTop ? 1 : -1;
      for (
        let y = backTop ? by + bh : by - 1;
        y >= 0 && y < rows;
        y += pathDir
      ) {
        cells[cellKey(entryX, y)] = "road";
      }

      // Окна по внешним стенам зала — через одну-две клетки.
      const hallTop = backTop ? backY : by;
      const hallBottom = backTop ? by + bh : backY;
      const winStep = randInt(random, 2, 3);
      for (let x = bx + 1; x < bx + bw - 1; x += winStep) {
        const wall = backTop ? by + bh : by;
        if (x !== entryX) walls[wallKey(x, wall, "h")] = "window";
      }
      for (let y = hallTop + 1; y < hallBottom - 1; y += winStep) {
        walls[wallKey(bx, y, "v")] = "window";
        walls[wallKey(bx + bw, y, "v")] = "window";
      }

      const busy = new Set<string>();
      const put = (kind: PropKind, x: number, y: number): boolean => {
        if (x < bx || y < hallTop || x >= bx + bw || y >= hallBottom) return false;
        const key = cellKey(x, y);
        if (busy.has(key)) return false;
        busy.add(key);
        props.push({ kind, x, y });
        return true;
      };

      // Стойка: сплошной ряд поперёк зала, у стены рядом с кухней. Клетки
      // стойки сливаются в одну столешницу, поэтому ряд идёт вдоль той оси,
      // по которой нарисована сама стойка, — поперёк, а не вдоль.
      const barY = backTop ? hallTop : hallBottom - 1;
      const barLen = Math.max(3, Math.min(bw - 4, 6));
      const barLeft = random() < 0.5;
      const barStart = barLeft ? bx + 1 : bx + bw - 1 - barLen;
      for (let i = 0; i < barLen; i += 1) put("bar", barStart + i, barY);
      // Бочки по краям стойки — там, где им и место.
      put("barrel", barStart - 1, barY);
      put("barrel", barStart + barLen, barY);

      // Очаг у дальней от стойки стены.
      const hearthY = backTop ? hallBottom - 1 : hallTop;
      put(
        "campfire",
        barLeft ? bx + bw - 2 : bx + 1,
        hearthY,
      );

      /*
       * Столы со стульями. Стул рядом со столом — это и есть масштаб: одинокий
       * столик посреди зала читается как точка, а стол с тремя стульями
       * вокруг сразу говорит, что клетка — это полтора метра и за неё садится
       * человек.
       */
      const seatTop = backTop ? hallTop + 1 : hallTop;
      const seatBottom = backTop ? hallBottom : hallBottom - 1;
      for (let y = seatTop + 1; y < seatBottom - 1; y += 3) {
        for (let x = bx + 1; x < bx + bw - 1; x += 3) {
          if (random() < 0.2) continue;
          if (!put("table", x, y)) continue;
          const seats: [number, number][] = [
            [x - 1, y],
            [x + 1, y],
            [x, y - 1],
            [x, y + 1],
          ];
          let placed = 0;
          for (const [sx, sy] of seats) {
            if (placed >= randInt(random, 2, 3)) break;
            if (put("chair", sx, sy)) placed += 1;
          }
        }
      }

      // Задняя половина: кухня с бочками и ящиками, комнаты с кроватями.
      for (let i = 0; i < randInt(random, 4, 7); i += 1) {
        const x = randInt(random, bx, bx + bw - 1);
        const y = randInt(random, backTopY, backTopY + backDepth - 1);
        const key = cellKey(x, y);
        if (busy.has(key)) continue;
        busy.add(key);
        props.push({
          kind: pick(random, ["bed", "chest", "crate", "barrel", "bookshelf"]),
          x,
          y,
        });
      }

      return { baseTerrain: "plank", terrain: cells, props, walls };
    },
  },
  {
    key: "crossing",
    label: "Переправа",
    hint: "Извилистая река с мостом или бродом, дорога к переправе",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      const props: { kind: PropKind; x: number; y: number }[] = [];

      // Река течёт поперёк или вдоль карты, извивается, ширина 2–4 клетки.
      const acrossX = random() < 0.7;
      const steps = acrossX ? cols : rows;
      const limit = (acrossX ? rows : cols) - 3;
      const width = randInt(random, 2, 4);
      const line = meander(random, steps, randInt(random, 2, limit), 2, limit);
      const river = new Set<string>();
      line.forEach((v, i) => {
        for (let w = 0; w < width; w += 1) {
          const [x, y] = acrossX ? [i, v + w] : [v + w, i];
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          cells[cellKey(x, y)] = w === 0 || w === width - 1 ? "water" : "deep";
          river.add(cellKey(x, y));
        }
      });

      // Переправа: мост, брод или и то и другое — но хотя бы одна всегда.
      const crossings = randInt(random, 1, 2);
      const bridgeAt: number[] = [];
      for (let c = 0; c < crossings; c += 1) {
        const at = randInt(random, 2, steps - 3);
        if (bridgeAt.some((v) => Math.abs(v - at) < 4)) continue;
        bridgeAt.push(at);
        const ford = random() < 0.35;
        const span = ford ? 1 : randInt(random, 1, 2);
        for (let s = 0; s <= span; s += 1) {
          const idx = Math.min(steps - 1, at + s);
          const v = line[idx];
          for (let w = 0; w < width; w += 1) {
            const [x, y] = acrossX ? [idx, v + w] : [v + w, idx];
            if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
            // Брод остаётся водой, но мелкой: пройти можно, хоть и медленно.
            cells[cellKey(x, y)] = ford ? "water" : "road";
          }
        }
      }
      if (bridgeAt.length === 0) {
        const at = Math.floor(steps / 2);
        const v = line[at];
        for (let w = 0; w < width; w += 1) {
          const [x, y] = acrossX ? [at, v + w] : [v + w, at];
          if (x >= 0 && y >= 0 && x < cols && y < rows)
            cells[cellKey(x, y)] = "road";
        }
        bridgeAt.push(at);
      }

      // Дорога, ведущая к первой переправе с обоих берегов.
      const road = bridgeAt[0];
      for (let i = 0; i < (acrossX ? rows : cols); i += 1) {
        const [x, y] = acrossX ? [road, i] : [i, road];
        if (x >= cols || y >= rows) continue;
        if (river.has(cellKey(x, y))) continue;
        cells[cellKey(x, y)] = "road";
      }

      // Берега: заросли, валуны и одинокое дерево — свои у каждой карты.
      const ns = randInt(random, 1, 9999);
      const green = 0.82 + random() * 0.1;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          if (cells[cellKey(x, y)]) continue;
          const n = noise(x, y, ns);
          if (n > green + 0.08) cells[cellKey(x, y)] = "forest";
          else if (n > green) cells[cellKey(x, y)] = "bush";
          else if (n < 0.03) cells[cellKey(x, y)] = "rubble";
        }
      }
      for (let i = 0; i < randInt(random, 0, 2); i += 1) {
        const x = randInt(random, 0, cols - 1);
        const y = randInt(random, 0, rows - 1);
        if (cells[cellKey(x, y)]) continue;
        props.push({ kind: pick(random, ["campfire", "crate", "barrel"]), x, y });
      }
      return { baseTerrain: "grass", terrain: cells, props };
    },
  },
  {
    key: "volcano",
    label: "Вулкан",
    hint: "Потоки лавы, осыпи и провалы",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      const ns = randInt(random, 1, 9999);
      const rocky = 0.74 + random() * 0.1;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const n = noise(x, y, ns);
          if (n > rocky) cells[cellKey(x, y)] = "rubble";
          else if (n < 0.05) cells[cellKey(x, y)] = "pit";
        }
      }
      // Лава течёт руслами, а не пятнами: одна-три жилы через всю карту.
      for (let i = 0; i < randInt(random, 1, 3); i += 1) {
        const vertical = random() < 0.5;
        const steps = vertical ? rows : cols;
        const limit = (vertical ? cols : rows) - 2;
        const line = meander(random, steps, randInt(random, 1, limit), 1, limit);
        line.forEach((v, j) => {
          const [x, y] = vertical ? [v, j] : [j, v];
          cells[cellKey(x, y)] = "lava";
          if (random() < 0.35) {
            const [x2, y2] = vertical ? [v + 1, j] : [j, v + 1];
            if (x2 < cols && y2 < rows) cells[cellKey(x2, y2)] = "lava";
          }
        });
      }
      return { baseTerrain: "sand", terrain: cells };
    },
  },
  {
    key: "tundra",
    label: "Снежная пустошь",
    hint: "Снег, полыньи, валуны и застывшая протока",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      const ns = randInt(random, 1, 9999);
      const rocks = 0.82 + random() * 0.1;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const n = noise(x, y, ns);
          if (n > rocks + 0.08) cells[cellKey(x, y)] = "water";
          else if (n > rocks) cells[cellKey(x, y)] = "rubble";
        }
      }
      // Замёрзшая протока: полыньи вдоль неё — главная опасность местности.
      if (random() < 0.7) {
        const vertical = random() < 0.5;
        const steps = vertical ? rows : cols;
        const limit = (vertical ? cols : rows) - 2;
        const line = meander(random, steps, randInt(random, 1, limit), 1, limit);
        line.forEach((v, i) => {
          const [x, y] = vertical ? [v, i] : [i, v];
          cells[cellKey(x, y)] = random() < 0.3 ? "deep" : "water";
        });
      }
      // Валуны кучками — за ними прячутся.
      for (let i = 0; i < randInt(random, 1, 4); i += 1) {
        const px = randInt(random, 1, cols - 2);
        const py = randInt(random, 1, rows - 2);
        for (let k = 0; k < randInt(random, 2, 5); k += 1) {
          const x = px + randInt(random, -1, 1);
          const y = py + randInt(random, -1, 1);
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          if (cells[cellKey(x, y)]) continue;
          cells[cellKey(x, y)] = "rubble";
        }
      }
      return { baseTerrain: "snow", terrain: cells };
    },
  },
  {
    key: "warren",
    label: "Комнаты и коридоры",
    hint: "Настоящее подземелье: комнаты, проходы между ними, двери и обстановка",
    build: (cols, rows, random) => {
      // Комнаты расставляются жадно: пробуем поставить прямоугольник, и если
      // он ни с чем не пересекается — берём. Потом соединяем центры коридорами
      // в порядке появления, поэтому связный проход есть всегда.
      const cells: Record<string, Terrain> = {};
      const props: { kind: PropKind; x: number; y: number }[] = [];

      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) cells[cellKey(x, y)] = "wall";
      }

      interface Room { x: number; y: number; w: number; h: number; }
      const rooms: Room[] = [];
      const attempts = Math.max(20, Math.floor((cols * rows) / 12));

      for (let i = 0; i < attempts && rooms.length < 9; i += 1) {
        const w = 3 + Math.floor(random() * 4);
        const h = 3 + Math.floor(random() * 4);
        const x = 1 + Math.floor(random() * Math.max(1, cols - w - 2));
        const y = 1 + Math.floor(random() * Math.max(1, rows - h - 2));
        const clash = rooms.some(
          (r) =>
            x - 1 < r.x + r.w + 1 &&
            x + w + 1 > r.x - 1 &&
            y - 1 < r.y + r.h + 1 &&
            y + h + 1 > r.y - 1,
        );
        if (clash) continue;
        rooms.push({ x, y, w, h });
        for (let dy = 0; dy < h; dy += 1) {
          for (let dx = 0; dx < w; dx += 1) {
            cells[cellKey(x + dx, y + dy)] = "floor";
          }
        }
      }

      const carve = (x: number, y: number) => {
        if (x <= 0 || y <= 0 || x >= cols - 1 || y >= rows - 1) return;
        cells[cellKey(x, y)] = "floor";
      };

      for (let i = 1; i < rooms.length; i += 1) {
        const a = rooms[i - 1];
        const b = rooms[i];
        const ax = Math.floor(a.x + a.w / 2);
        const ay = Math.floor(a.y + a.h / 2);
        const bx = Math.floor(b.x + b.w / 2);
        const by = Math.floor(b.y + b.h / 2);
        // Коридор буквой «Г»: сначала по горизонтали, потом по вертикали.
        for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x += 1) carve(x, ay);
        for (let y = Math.min(ay, by); y <= Math.max(ay, by); y += 1) carve(bx, y);
      }

      // Двери там, где коридор входит в комнату: клетка пола, у которой
      // напротив друг друга стоят две стены.
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          if (cells[cellKey(x, y)] !== "floor") continue;
          const inRoom = rooms.some(
            (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h,
          );
          if (inRoom) continue;
          const wallH =
            cells[cellKey(x - 1, y)] === "wall" && cells[cellKey(x + 1, y)] === "wall";
          const wallV =
            cells[cellKey(x, y - 1)] === "wall" && cells[cellKey(x, y + 1)] === "wall";
          const touchesRoom = rooms.some(
            (r) =>
              (x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h),
          );
          if ((wallH || wallV) && touchesRoom && random() > 0.45) {
            cells[cellKey(x, y)] = "door";
          }
        }
      }

      // Обстановка: у стен комнат, чтобы не перегораживать проходы.
      const FURNITURE: PropKind[] = [
        "barrel", "crate", "table", "chair", "chest", "bookshelf", "bed",
        "column", "bones", "campfire",
      ];
      for (const room of rooms) {
        const count = 1 + Math.floor(random() * 3);
        for (let i = 0; i < count; i += 1) {
          const x = room.x + Math.floor(random() * room.w);
          const y = room.y + Math.floor(random() * room.h);
          if (cells[cellKey(x, y)] !== "floor") continue;
          if (props.some((p) => p.x === x && p.y === y)) continue;
          props.push({
            kind: FURNITURE[Math.floor(random() * FURNITURE.length)],
            x,
            y,
          });
        }
      }

      return { baseTerrain: "floor", terrain: cells, props };
    },
  },
  {
    key: "village",
    label: "Деревня",
    hint: "Дома вдоль улицы, колодец на площади, огороды",
    build: (cols, rows, random) => {
      const cells: Record<string, Terrain> = {};
      const props: { kind: PropKind; x: number; y: number }[] = [];
      const walls: Record<string, WallKind> = {};

      // Улица посередине, дома по обе стороны от неё.
      const streetY = Math.floor(rows / 2);
      for (let x = 0; x < cols; x += 1) {
        cells[cellKey(x, streetY)] = "road";
        cells[cellKey(x, streetY + 1)] = "road";
      }

      const house = (hx: number, hy: number, w: number, h: number) => {
        // Примерно у каждого третьего дома срезан задний угол — получается
        // пристройка буквой Г. Улица из одинаковых коробок выглядит чертежом,
        // а не деревней; вырез идёт со стороны, отвёрнутой от улицы, чтобы
        // фасад с дверью остался ровным.
        const ell = w >= 4 && h >= 3 && random() < 0.45;
        const cutW = ell ? Math.max(1, Math.floor(w / 2) - 1) : 0;
        const cutH = ell ? 1 : 0;
        const cutLeft = random() < 0.5 ? hx : hx + w - cutW;
        const cutTop = hy < streetY ? hy : hy + h - cutH;
        const inside = (x: number, y: number) => {
          if (x < hx || x >= hx + w || y < hy || y >= hy + h) return false;
          if (!ell) return true;
          return !(x >= cutLeft && x < cutLeft + cutW && y >= cutTop && y < cutTop + cutH);
        };

        // Пол во всех клетках дома: стены стоят на границах и места не
        // занимают, поэтому домик четыре на три — это двенадцать клеток,
        // где можно стоять, а не два.
        for (let x = hx; x < hx + w; x += 1) {
          for (let y = hy; y < hy + h; y += 1) {
            if (inside(x, y)) cells[cellKey(x, y)] = "floor";
          }
        }
        // Стены по контуру: клетка внутри, сосед снаружи. Так один и тот же
        // код обходит и прямоугольник, и угол пристройки.
        for (let x = hx; x < hx + w; x += 1) {
          for (let y = hy; y < hy + h; y += 1) {
            if (!inside(x, y)) continue;
            if (!inside(x, y - 1)) walls[wallKey(x, y, "h")] = "wall";
            if (!inside(x, y + 1)) walls[wallKey(x, y + 1, "h")] = "wall";
            if (!inside(x - 1, y)) walls[wallKey(x, y, "v")] = "wall";
            if (!inside(x + 1, y)) walls[wallKey(x + 1, y, "v")] = "wall";
          }
        }

        // Дверь и окно со стороны улицы — там фасад целый при любой форме.
        const streetSide = hy < streetY ? hy + h : hy;
        const doorX = hx + Math.floor(random() * w);
        walls[wallKey(doorX, streetSide, "h")] = "door";
        const windowX = hx + Math.floor(random() * w);
        if (windowX !== doorX) walls[wallKey(windowX, streetSide, "h")] = "window";

        const kinds: PropKind[] = ["table", "chair", "bed", "barrel", "crate"];
        for (let i = 0; i < 2; i += 1) {
          const px = hx + Math.floor(random() * w);
          const py = hy + Math.floor(random() * h);
          // В срезанный угол мебель не ставим: там уже двор, а не комната.
          if (!inside(px, py)) continue;
          if (props.some((p) => p.x === px && p.y === py)) continue;
          props.push({ kind: kinds[Math.floor(random() * kinds.length)], x: px, y: py });
        }
      };

      let x = 1;
      while (x + 5 < cols) {
        const w = 4 + Math.floor(random() * 2);
        const h = 3 + Math.floor(random() * 2);
        if (streetY - h - 1 >= 0) house(x, streetY - h - 1, w, h);
        if (streetY + 2 + h < rows) house(x, streetY + 2, w, h);
        x += w + 2;
      }

      // Площадь с колодцем посередине улицы.
      const wellX = Math.floor(cols / 2);
      props.push({ kind: "well", x: wellX, y: streetY });
      props.push({ kind: "campfire", x: Math.max(1, wellX - 3), y: streetY + 1 });

      // Огороды и деревья по краям.
      for (let y = 0; y < rows; y += 1) {
        for (let cx = 0; cx < cols; cx += 1) {
          if (cells[cellKey(cx, y)]) continue;
          const n = noise(cx, y, 41);
          if (n > 0.93) cells[cellKey(cx, y)] = "tree";
          else if (n > 0.86) cells[cellKey(cx, y)] = "bush";
        }
      }

      return { baseTerrain: "grass", terrain: cells, props, walls };
    },
  },
  {
    key: "cavern",
    label: "Пещерные ходы",
    hint: "Извилистые проходы и залы, натёки камня, подземное озеро",
    build: (cols, rows, random) => {
      // Клеточный автомат: случайный шум сглаживается, пока не останутся
      // связные полости с округлыми стенами — так пещера выглядит выточенной
      // водой, а не нарисованной по линейке.
      let grid: boolean[][] = [];
      for (let y = 0; y < rows; y += 1) {
        grid.push(
          Array.from({ length: cols }, (_, x) =>
            x === 0 || y === 0 || x === cols - 1 || y === rows - 1
              ? true
              : random() < 0.47,
          ),
        );
      }

      // Правило «4-5»: клетка становится камнем, если камня вокруг больше
      // четырёх, и пустотой, если меньше четырёх; на ровно четырёх остаётся
      // как была. Шесть проходов сглаживают шум до округлых полостей —
      // меньше проходов оставляют угловатый лабиринт вместо пещеры.
      for (let step = 0; step < 6; step += 1) {
        const next = grid.map((row) => [...row]);
        for (let y = 1; y < rows - 1; y += 1) {
          for (let x = 1; x < cols - 1; x += 1) {
            let walls = 0;
            for (let dy = -1; dy <= 1; dy += 1) {
              for (let dx = -1; dx <= 1; dx += 1) {
                if (dx === 0 && dy === 0) continue;
                if (grid[y + dy][x + dx]) walls += 1;
              }
            }
            // Камень остаётся камнем при четырёх соседях, а пустота
            // зарастает только при пяти: иначе одиночные глыбы не рассасываются
            // и вместо пещеры получается лабиринт из кубиков.
            next[y][x] = grid[y][x] ? walls >= 4 : walls >= 5;
          }
        }
        grid = next;
      }

      // Пустоты, не связанные с самой большой, засыпаем: иначе на карте
      // остаются недостижимые карманы, которые мастер заметит только за столом.
      const seen: boolean[][] = grid.map((row) => row.map(() => false));
      let best: [number, number][] = [];
      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          if (grid[y][x] || seen[y][x]) continue;
          const area: [number, number][] = [];
          const stack: [number, number][] = [[x, y]];
          while (stack.length) {
            const [cx, cy] = stack.pop()!;
            if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
            if (grid[cy][cx] || seen[cy][cx]) continue;
            seen[cy][cx] = true;
            area.push([cx, cy]);
            stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
          }
          if (area.length > best.length) best = area;
        }
      }
      const keep = new Set(best.map(([x, y]) => `${x},${y}`));
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          if (!grid[y][x] && !keep.has(`${x},${y}`)) grid[y][x] = true;
        }
      }

      const cells: Record<string, Terrain> = {};
      const props: { kind: PropKind; x: number; y: number }[] = [];
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          if (grid[y][x]) {
            cells[cellKey(x, y)] = "wall";
            continue;
          }
          if (noise(x, y, 53) > 0.9) cells[cellKey(x, y)] = "rubble";
        }
      }

      // Озерца: пятнами по несколько клеток, а не отдельными синими квадратами.
      for (let i = 0; i < 3; i += 1) {
        const px = 2 + Math.floor(random() * (cols - 4));
        const py = 2 + Math.floor(random() * (rows - 4));
        if (grid[py][px]) continue;
        const radius = 1 + Math.floor(random() * 2);
        for (let dy = -radius; dy <= radius; dy += 1) {
          for (let dx = -radius; dx <= radius; dx += 1) {
            const x = px + dx;
            const y = py + dy;
            if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1) continue;
            if (grid[y][x]) continue;
            if (dx * dx + dy * dy > radius * radius + 1) continue;
            cells[cellKey(x, y)] = dx === 0 && dy === 0 ? "deep" : "water";
          }
        }
      }

      // Немного находок в пустотах.
      for (let i = 0; i < 5; i += 1) {
        const x = 1 + Math.floor(random() * (cols - 2));
        const y = 1 + Math.floor(random() * (rows - 2));
        if (cells[cellKey(x, y)]) continue;
        if (props.some((p) => p.x === x && p.y === y)) continue;
        props.push({ kind: i % 2 ? "bones" : "column", x, y });
      }

      return { baseTerrain: "floor", terrain: cells, props };
    },
  },
];

export function findPreset(key: string): MapPreset | null {
  return MAP_PRESETS.find((p) => p.key === key) ?? null;
}

/* ------------------------------------------------------------------ */
/* Операции над картами                                                */
/* ------------------------------------------------------------------ */

export function createMap(
  state: MapsState,
  input: {
    name?: string;
    campaignId?: string | null;
    cols?: number;
    rows?: number;
    cellFeet?: number;
    /** Заготовка местности: подземелье, лес, переправа и так далее. */
    preset?: string;
    /** Зерно построения. Не задано — своё на каждое нажатие. */
    seed?: number;
  } = {},
  options: { id?: string; now?: string } = {},
): MapsState {
  const stamp = options.now ?? nowIso();
  const cols = clampInt(
    input.cols ?? DEFAULT_COLS,
    MIN_COLS,
    MAX_COLS,
    DEFAULT_COLS,
  );
  const rows = clampInt(
    input.rows ?? DEFAULT_ROWS,
    MIN_ROWS,
    MAX_ROWS,
    DEFAULT_ROWS,
  );
  const preset = input.preset ? findPreset(input.preset) : null;
  const built = preset
    ? preset.build(cols, rows, seededRandom(input.seed ?? mapSeed()))
    : null;
  const map: BattleMap = {
    id: options.id ?? newMapId(),
    campaignId: input.campaignId ?? null,
    name:
      (input.name ?? preset?.label ?? "Новая карта").trim() || "Новая карта",
    cols,
    rows,
    cellFeet: clampInt(input.cellFeet ?? 5, 1, 100, 5),
    levels: [
      {
        name: "Этаж 1",
        terrain: built?.terrain ?? {},
        baseTerrain: built?.baseTerrain ?? "floor",
        walls: built?.walls ?? {},
        // Обстановку заготовки ставим сразу: комната без единой бочки читается
        // чертежом, а не местом, где что-то происходит.
        props: (built?.props ?? []).map((prop) => ({ ...prop, id: newPropId() })),
        fog: "",
      },
    ],
    level: 0,
    background: null,
    tokens: [],
    createdAt: stamp,
    updatedAt: stamp,
  };
  return { maps: [map, ...state.maps], currentId: map.id };
}

function mapMap(
  state: MapsState,
  id: string,
  fn: (map: BattleMap) => BattleMap,
  now?: string,
): MapsState {
  let changed = false;
  const maps = state.maps.map((m) => {
    if (m.id !== id) return m;
    const next = fn(m);
    if (next === m) return m;
    changed = true;
    return { ...next, updatedAt: now ?? nowIso() };
  });
  return changed ? { ...state, maps } : state;
}

/**
 * Правка активного этажа. Почти все действия мастера — кисть, стены, туман,
 * предметы — относятся к тому этажу, который он видит, поэтому проходят здесь.
 */
function mapLevel(
  state: MapsState,
  id: string,
  fn: (level: MapLevel, map: BattleMap) => MapLevel,
  now?: string,
): MapsState {
  return mapMap(
    state,
    id,
    (m) => {
      const index = Math.min(Math.max(0, m.level), m.levels.length - 1);
      const current = m.levels[index];
      const next = fn(current, m);
      if (next === current) return m;
      const levels = [...m.levels];
      levels[index] = next;
      return { ...m, levels };
    },
    now,
  );
}

/** Переключиться на другой этаж. */
export function setLevel(
  state: MapsState,
  id: string,
  index: number,
  now?: string,
): MapsState {
  return mapMap(
    state,
    id,
    (m) => {
      if (index < 0 || index >= m.levels.length || index === m.level) return m;
      return { ...m, level: index };
    },
    now,
  );
}

/**
 * Добавить этаж. Новый этаж пустой и с тем же фоном, что и текущий: второй
 * этаж башни начинается с того же камня, а не с чистого поля.
 */
export function addLevel(
  state: MapsState,
  id: string,
  name?: string,
  now?: string,
): MapsState {
  return mapMap(
    state,
    id,
    (m) => {
      if (m.levels.length >= MAX_LEVELS) return m;
      // Новый этаж начинается пустым, а не полом во всё поле: иначе второй
      // этаж башни накрыл бы плитой весь двор, и от подложки нижнего этажа
      // не было бы никакого толку.
      const level = emptyLevel(
        (name ?? `Этаж ${m.levels.length + 1}`).trim() || `Этаж ${m.levels.length + 1}`,
        "void",
      );
      return { ...m, levels: [...m.levels, level], level: m.levels.length };
    },
    now,
  );
}

/**
 * Убрать этаж вместе со всем, что на нём стоит. Последний не убирается:
 * карта без единого этажа — это карта, которую не на чем рисовать.
 */
export function removeLevel(
  state: MapsState,
  id: string,
  index: number,
  now?: string,
): MapsState {
  return mapMap(
    state,
    id,
    (m) => {
      if (m.levels.length <= 1) return m;
      if (index < 0 || index >= m.levels.length) return m;
      const levels = m.levels.filter((_, i) => i !== index);
      // Фишки убранного этажа уходят вместе с ним, остальные съезжают вниз.
      const tokens = m.tokens
        .filter((t) => (t.level ?? 0) !== index)
        .map((t) => ({
          ...t,
          level: (t.level ?? 0) > index ? (t.level ?? 0) - 1 : (t.level ?? 0),
        }));
      return {
        ...m,
        levels,
        tokens,
        level: Math.min(m.level, levels.length - 1),
      };
    },
    now,
  );
}

export function renameLevel(
  state: MapsState,
  id: string,
  index: number,
  name: string,
  now?: string,
): MapsState {
  return mapMap(
    state,
    id,
    (m) => {
      const level = m.levels[index];
      const trimmed = name.trim();
      if (!level || !trimmed || level.name === trimmed) return m;
      const levels = [...m.levels];
      levels[index] = { ...level, name: trimmed };
      return { ...m, levels };
    },
    now,
  );
}

/** Фишки текущего этажа: на других этажах их не видно и не двигают. */
export function tokensOnLevel(map: BattleMap): MapToken[] {
  return map.tokens.filter((t) => (t.level ?? 0) === map.level);
}

export function renameMap(
  state: MapsState,
  id: string,
  name: string,
  now?: string,
): MapsState {
  const trimmed = name.trim();
  if (!trimmed) return state;
  return mapMap(state, id, (m) => ({ ...m, name: trimmed }), now);
}

/** Меняет размер поля; фишки, оказавшиеся снаружи, подтягиваются внутрь. */
/** Перекладывает карту под другую заготовку; фишки остаются на местах. */
export function applyPreset(
  state: MapsState,
  id: string,
  presetKey: string,
  now?: string,
  seed?: number,
): MapsState {
  const preset = findPreset(presetKey);
  if (!preset) return state;
  // Зерно берём один раз на вызов: каждое нажатие «Перестелить местность»
  // даёт другую карту, а тот же seed повторяет её один в один.
  const random = seededRandom(seed ?? mapSeed());
  return mapLevel(
    state,
    id,
    (level, m) => {
      // Заготовка перестраивает только открытый этаж: подвал под новой
      // деревней остаётся тем, что мастер там нарисовал.
      const built = preset.build(m.cols, m.rows, random);
      return {
        ...level,
        terrain: built.terrain,
        baseTerrain: built.baseTerrain,
        walls: built.walls ?? {},
        props: (built.props ?? []).map((p) => ({ ...p, id: newPropId() })),
      };
    },
    now,
  );
}

/** Закрашивает одну клетку. Тип, совпавший с фоном, из карты убирается. */
export function paintCell(
  state: MapsState,
  id: string,
  x: number,
  y: number,
  type: Terrain,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return level;
      if (terrainAt(m, x, y) === type) return level;
      const terrain = { ...level.terrain };
      if (type === level.baseTerrain) delete terrain[cellKey(x, y)];
      else terrain[cellKey(x, y)] = type;
      return { ...level, terrain };
    },
    now,
  );
}

/** Меняет общий фон, оставляя закрашенные клетки как есть. */
export function setBaseTerrain(
  state: MapsState,
  id: string,
  type: Terrain,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level) => {
      if (level.baseTerrain === type) return level;
      // Клетки, совпавшие с новым фоном, больше хранить незачем.
      const terrain: Record<string, Terrain> = {};
      for (const [key, value] of Object.entries(level.terrain)) {
        if (value !== type) terrain[key] = value;
      }
      return { ...level, baseTerrain: type, terrain };
    },
    now,
  );
}

/**
 * Открывает или скрывает одну клетку тумана. Кисть мастера — ровно это.
 */
export function setFog(
  state: MapsState,
  id: string,
  x: number,
  y: number,
  hidden: boolean,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return level;
      if (isHidden(m, x, y) === hidden) return level;
      const chars = fogChars(m);
      chars[y * m.cols + x] = hidden ? "1" : "0";
      return { ...level, fog: fogFromChars(chars) };
    },
    now,
  );
}

/** Скрыть всю карту или открыть её целиком. */
export function fillFog(
  state: MapsState,
  id: string,
  hidden: boolean,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      const fog = hidden ? "1".repeat(m.cols * m.rows) : "";
      return level.fog === fog ? level : { ...level, fog };
    },
    now,
  );
}

/** Прямоугольник по двум углам, обрезанный по краям карты. */
function rectOf(
  m: BattleMap,
  a: { x: number; y: number },
  b: { x: number; y: number },
): { x0: number; y0: number; x1: number; y1: number } {
  return {
    x0: Math.max(0, Math.min(a.x, b.x)),
    y0: Math.max(0, Math.min(a.y, b.y)),
    x1: Math.min(m.cols - 1, Math.max(a.x, b.x)),
    y1: Math.min(m.rows - 1, Math.max(a.y, b.y)),
  };
}

/**
 * Заливает прямоугольную область местностью.
 *
 * Кистью по клетке комнату десять на десять красят сто раз, и это единственное,
 * чем занимался мастер при подготовке карты. Выделение области закрывает её за
 * одно движение.
 */
export function fillRect(
  state: MapsState,
  id: string,
  a: { x: number; y: number },
  b: { x: number; y: number },
  type: Terrain,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      const r = rectOf(m, a, b);
      const terrain = { ...level.terrain };
      let changed = false;
      for (let y = r.y0; y <= r.y1; y++) {
        for (let x = r.x0; x <= r.x1; x++) {
          const key = cellKey(x, y);
          if (type === level.baseTerrain) {
            if (key in terrain) {
              delete terrain[key];
              changed = true;
            }
          } else if (terrain[key] !== type) {
            terrain[key] = type;
            changed = true;
          }
        }
      }
      return changed ? { ...level, terrain } : level;
    },
    now,
  );
}

/**
 * Ставит стены по контуру области, а `null` — снимает их.
 *
 * Стены живут на границах клеток, поэтому контур — это верхние границы верхнего
 * ряда, нижние границы нижнего и боковые по краям: комната три на три остаётся
 * девятью клетками, где можно стоять.
 */
export function outlineRect(
  state: MapsState,
  id: string,
  a: { x: number; y: number },
  b: { x: number; y: number },
  kind: WallKind | null,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      const r = rectOf(m, a, b);
      const walls = { ...level.walls };
      let changed = false;
      const put = (x: number, y: number, side: WallSide) => {
        const key = wallKey(x, y, side);
        if (kind === null) {
          if (key in walls) {
            delete walls[key];
            changed = true;
          }
        } else if (walls[key] !== kind) {
          walls[key] = kind;
          changed = true;
        }
      };
      for (let x = r.x0; x <= r.x1; x++) {
        put(x, r.y0, "h");
        put(x, r.y1 + 1, "h");
      }
      for (let y = r.y0; y <= r.y1; y++) {
        put(r.x0, y, "v");
        put(r.x1 + 1, y, "v");
      }
      return changed ? { ...level, walls } : level;
    },
    now,
  );
}

/** Убирает все предметы внутри области. */
export function clearPropsIn(
  state: MapsState,
  id: string,
  a: { x: number; y: number },
  b: { x: number; y: number },
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      const r = rectOf(m, a, b);
      const props = level.props.filter(
        (prop) =>
          prop.x < r.x0 || prop.x > r.x1 || prop.y < r.y0 || prop.y > r.y1,
      );
      return props.length === level.props.length ? level : { ...level, props };
    },
    now,
  );
}

/** Прячет или открывает туман в области. */
export function fogRect(
  state: MapsState,
  id: string,
  a: { x: number; y: number },
  b: { x: number; y: number },
  hidden: boolean,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      const r = rectOf(m, a, b);
      const size = m.cols * m.rows;
      const bits = (level.fog || "0".repeat(size)).padEnd(size, "0").split("");
      let changed = false;
      for (let y = r.y0; y <= r.y1; y++) {
        for (let x = r.x0; x <= r.x1; x++) {
          const at = y * m.cols + x;
          const want = hidden ? "1" : "0";
          if (bits[at] !== want) {
            bits[at] = want;
            changed = true;
          }
        }
      }
      if (!changed) return level;
      const fog = bits.join("");
      return { ...level, fog: /^0*$/.test(fog) ? "" : fog };
    },
    now,
  );
}

/**
 * Открывает комнату от указанной клетки: заливка расходится по клеткам, сквозь
 * которые видно, и останавливается на стенах и закрытых дверях. Через открытую
 * дверь и окно свет проходит — именно так «заглядывают в окно» и «открывают
 * дверь», не открывая всю карту вручную.
 *
 * Границы комнаты тоже открываются: стены видно с той стороны, где стоишь.
 */
export function revealFrom(
  state: MapsState,
  id: string,
  startX: number,
  startY: number,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      if (startX < 0 || startY < 0 || startX >= m.cols || startY >= m.rows)
        return level;
      const chars = fogChars(m);
      const seen = new Set<number>();
      const queue: Array<[number, number]> = [[startX, startY]];

      const show = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return;
        chars[y * m.cols + x] = "0";
      };

      while (queue.length > 0) {
        const [x, y] = queue.shift()!;
        if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) continue;
        const index = y * m.cols + x;
        if (seen.has(index)) continue;
        seen.add(index);
        show(x, y);
        // За непрозрачной клеткой ничего не видно — саму её показываем, но
        // дальше не идём.
        if (blocksSight(m, x, y) && !(x === startX && y === startY)) continue;
        // Углы комнаты видно, хотя по прямой до них не дойти, поэтому соседей
        // открываем по всем восьми сторонам. А расходится заливка только по
        // четырём: иначе свет пролезал бы в соседнюю комнату через касание
        // стен углом.
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) show(x + dx, y + dy);
        }
        // Свет останавливают и стены на границах клеток — иначе комната,
        // сложенная из перегородок, освещалась бы насквозь.
        for (const [nx, ny] of [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ] as [number, number][]) {
          if (blocksView(m, x, y, nx, ny)) {
            // Саму стену и то, что прямо за ней, мастер видит: он стоит рядом.
            show(nx, ny);
            continue;
          }
          queue.push([nx, ny]);
        }
      }

      const fog = fogFromChars(chars);
      return fog === level.fog ? level : { ...level, fog };
    },
    now,
  );
}

/** Открывает или закрывает дверь в клетке. */
export function toggleDoor(
  state: MapsState,
  id: string,
  x: number,
  y: number,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      const type = terrainAt(m, x, y);
      if (!isDoor(type)) return level;
      const next: Terrain = type === "door" ? "doorOpen" : "door";
      const terrain = { ...level.terrain };
      if (next === level.baseTerrain) delete terrain[cellKey(x, y)];
      else terrain[cellKey(x, y)] = next;
      return { ...level, terrain };
    },
    now,
  );
}

/* ------------------------------------------------------------------ */
/* Здания                                                              */
/* ------------------------------------------------------------------ */

/**
 * Форма здания.
 *
 * Прямоугольник надоедает: улица из одинаковых коробок выглядит чертежом, а не
 * улицей. Поэтому форм несколько, и строятся они одинаково — сначала
 * определяется след (какие клетки внутри), потом по правилу «клетка внутри,
 * сосед снаружи» расставляются стены. Отдельного кода на каждую форму не
 * нужно: контур сам обходит угол буквы Г, проём буквы П и зубцы креста.
 */
export type BuildShape = "room" | "ell" | "yard" | "cross" | "tower";

export const BUILD_SHAPE_ORDER: BuildShape[] = ["room", "ell", "yard", "cross", "tower"];

export const BUILD_SHAPE_LABEL: Record<BuildShape, string> = {
  room: "Прямоугольник",
  ell: "Буквой Г",
  yard: "Буквой П",
  cross: "Крестом",
  tower: "Круглая башня",
};

export const BUILD_SHAPE_HINT: Record<BuildShape, string> = {
  room: "Дом или зал",
  ell: "Флигель сбоку: угол буквы там, откуда потянули",
  yard: "Дом с двором: проём смотрит туда, куда тянули",
  cross: "Храм или зал с четырьмя крыльями",
  tower: "Круглая башня с винтовой лестницей",
};

/**
 * Наименьший размер, при котором форма ещё читается. Если протянули меньше,
 * ставится обычный прямоугольник: лучше маленький дом, чем ничего в ответ на
 * движение мышью. Башня — исключение, круг в две клетки это столб.
 */
export const BUILD_SHAPE_MIN: Record<BuildShape, { w: number; h: number }> = {
  room: { w: 2, h: 2 },
  ell: { w: 4, h: 4 },
  yard: { w: 6, h: 4 },
  cross: { w: 5, h: 5 },
  tower: { w: 3, h: 3 },
};

interface BuildBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** След здания: какие клетки описанного прямоугольника попадают внутрь. */
function buildFootprint(
  shape: BuildShape,
  box: BuildBox,
  from: { x: number; y: number },
): (x: number, y: number) => boolean {
  const { left, top, right, bottom } = box;
  const w = right - left + 1;
  const h = bottom - top + 1;
  const inBox = (x: number, y: number) =>
    x >= left && x <= right && y >= top && y <= bottom;

  // С какого угла тянули: от этого зависит, куда смотрит вырез. Мастер видит
  // здание в движении и ожидает, что оно растёт от начальной точки.
  const startedLeft = from.x <= (left + right) / 2;
  const startedTop = from.y <= (top + bottom) / 2;

  if (shape === "tower") {
    const cx = (left + right + 1) / 2;
    const cy = (top + bottom + 1) / 2;
    const rx = w / 2;
    const ry = h / 2;
    return (x, y) => {
      if (!inBox(x, y)) return false;
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      return dx * dx + dy * dy <= 1;
    };
  }

  if (shape === "ell") {
    // Вырезан дальний от начала угол — получается буква Г в одном из четырёх
    // поворотов, смотря откуда тянули.
    const cutW = Math.floor(w / 2);
    const cutH = Math.floor(h / 2);
    const cutLeft = startedLeft ? right - cutW + 1 : left;
    const cutTop = startedTop ? bottom - cutH + 1 : top;
    return (x, y) =>
      inBox(x, y) &&
      !(x >= cutLeft && x < cutLeft + cutW && y >= cutTop && y < cutTop + cutH);
  }

  if (shape === "yard") {
    // Проём вырезан с той стороны, куда тянули: два крыла и перемычка между
    // ними. Крылья не тоньше двух клеток, иначе это коридор, а не дом.
    const arm = Math.max(2, Math.floor(w / 4));
    const back = Math.max(2, Math.floor(h / 3));
    const notchLeft = left + arm;
    const notchRight = right - arm;
    const notchTop = startedTop ? top + back : top;
    const notchBottom = startedTop ? bottom : bottom - back;
    return (x, y) =>
      inBox(x, y) &&
      !(x >= notchLeft && x <= notchRight && y >= notchTop && y <= notchBottom);
  }

  if (shape === "cross") {
    // Срезаны все четыре угла: крестовый зал, какие бывают у храмов.
    const cutW = Math.max(1, Math.floor((w - 1) / 3));
    const cutH = Math.max(1, Math.floor((h - 1) / 3));
    return (x, y) =>
      inBox(x, y) &&
      !(
        (x < left + cutW || x > right - cutW) &&
        (y < top + cutH || y > bottom - cutH)
      );
  }

  return inBox;
}

/**
 * Дверь на нижней стене: берётся самый длинный сплошной кусок нижнего ряда и
 * его середина. У буквы П нижний ряд разорван проёмом, и без этого дверь
 * могла бы встать в пустоту между крыльями.
 */
function doorCell(floor: [number, number][]): [number, number] {
  const maxY = floor.reduce((best, c) => Math.max(best, c[1]), -Infinity);
  const xs = floor.filter((c) => c[1] === maxY).map((c) => c[0]).sort((a, b) => a - b);

  let best: number[] = [];
  let run: number[] = [];
  for (const x of xs) {
    if (run.length === 0 || x === run[run.length - 1] + 1) run.push(x);
    else run = [x];
    if (run.length > best.length) best = [...run];
  }
  return [best[Math.floor((best.length - 1) / 2)], maxY];
}

/** Ребро стены: по нему ищут общий участок с соседним зданием. */
interface WallEdge {
  x: number;
  y: number;
  side: WallSide;
}

/**
 * Самый длинный сплошной участок общей стены. Проём пробивается посередине
 * него: если пристройка касается соседа двумя кусками стены, проход должен
 * появиться в широком, а не в щели у угла.
 */
function longestRun(edges: WallEdge[]): WallEdge[] {
  const runs = new Map<string, WallEdge[]>();
  for (const e of edges) {
    // Горизонтальные рёбра идут вдоль строки, вертикальные — вдоль столбца.
    const line = e.side === "h" ? `h${e.y}` : `v${e.x}`;
    const list = runs.get(line) ?? [];
    list.push(e);
    runs.set(line, list);
  }

  let best: WallEdge[] = [];
  for (const list of runs.values()) {
    list.sort((a, b) => (a.side === "h" ? a.x - b.x : a.y - b.y));
    let run: WallEdge[] = [];
    for (const e of list) {
      const prev = run[run.length - 1];
      const step = prev && (e.side === "h" ? e.x - prev.x : e.y - prev.y);
      if (!prev || step === 1) run.push(e);
      else run = [e];
      if (run.length > best.length) best = [...run];
    }
  }
  return best;
}

/**
 * Ставит здание выбранной формы: пол внутри, стены по контуру, дверь снизу и
 * лестница внутри. Так дом собирается одним движением, а не закрашиванием
 * каждой клетки.
 *
 * Здание можно строить по частям. Если новая часть встала вплотную к готовому
 * дому — так, что её контур лёг на его стену, — она считается пристройкой:
 * в общей стене пробивается проём, а второго крыльца и второй лестницы не
 * появляется. Иначе дом из двух крыльев выходил бы с двумя входными дверями
 * и глухой перегородкой между ними, и мастеру пришлось бы доделывать руками.
 */
export function drawBuilding(
  state: MapsState,
  id: string,
  shape: BuildShape,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level, m) => {
      const box: BuildBox = {
        left: Math.max(0, Math.min(x0, x1)),
        right: Math.min(m.cols - 1, Math.max(x0, x1)),
        top: Math.max(0, Math.min(y0, y1)),
        bottom: Math.min(m.rows - 1, Math.max(y0, y1)),
      };
      const w = box.right - box.left + 1;
      const h = box.bottom - box.top + 1;

      // Меньше двух клеток по стороне — это не комната, а чулан.
      if (w < 2 || h < 2) return level;
      const min = BUILD_SHAPE_MIN[shape];
      if (w < min.w || h < min.h) {
        // Башня в две клетки — столб, её не строим вовсе. Остальные фигуры
        // на малом размере просто становятся комнатой.
        if (shape === "tower") return level;
        shape = "room";
      }

      const from = { x: x0, y: y0 };
      const inside = buildFootprint(shape, box, from);

      const terrain = { ...level.terrain };
      const put = (x: number, y: number, type: Terrain) => {
        if (type === level.baseTerrain) delete terrain[cellKey(x, y)];
        else terrain[cellKey(x, y)] = type;
      };

      const floor: [number, number][] = [];
      for (let y = box.top; y <= box.bottom; y += 1) {
        for (let x = box.left; x <= box.right; x += 1) {
          if (!inside(x, y)) continue;
          put(x, y, "floor");
          floor.push([x, y]);
        }
      }
      if (floor.length === 0) return level;

      const walls = { ...level.walls };

      // Внутри новой части перегородок быть не должно: если здание легло
      // поверх старого, его стены оказались бы посреди комнаты.
      for (const [x, y] of floor) {
        if (inside(x, y + 1)) delete walls[wallKey(x, y + 1, "h")];
        if (inside(x + 1, y)) delete walls[wallKey(x + 1, y, "v")];
      }

      // Где можно стоять: по этому признаку соседняя клетка считается чужой
      // комнатой, а не улицей.
      const indoor = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return false;
        const type = terrain[cellKey(x, y)] ?? level.baseTerrain;
        return type === "floor" || type === "stairs" || type === "spiral";
      };

      // Стены по контуру: клетка внутри, сосед снаружи. Если на этом ребре уже
      // стоит стена соседнего дома, ребро общее — здания срастаются.
      const shared: WallEdge[] = [];
      const contour = (x: number, y: number, ex: number, ey: number, side: WallSide) => {
        const key = wallKey(ex, ey, side);
        const standing = walls[key];
        const nx = side === "h" ? x : ex === x ? x - 1 : x + 1;
        const ny = side === "h" ? (ey === y ? y - 1 : y + 1) : y;
        if (standing && indoor(nx, ny)) {
          shared.push({ x: ex, y: ey, side });
          return; // чужую стену не трогаем: она станет перегородкой
        }
        walls[key] = "wall";
      };

      for (const [x, y] of floor) {
        if (!inside(x, y - 1)) contour(x, y, x, y, "h");
        if (!inside(x, y + 1)) contour(x, y, x, y + 1, "h");
        if (!inside(x - 1, y)) contour(x, y, x, y, "v");
        if (!inside(x + 1, y)) contour(x, y, x + 1, y, "v");
      }

      const [doorX, doorY] = doorCell(floor);

      if (shared.length > 0) {
        // Пристройка: вход в дом уже есть, нужен проход между крыльями.
        const passable = shared.some((e) => {
          const kind = walls[wallKey(e.x, e.y, e.side)];
          return kind === "door" || kind === "doorOpen";
        });
        if (!passable) {
          const run = longestRun(shared);
          const middle = run[Math.floor((run.length - 1) / 2)];
          walls[wallKey(middle.x, middle.y, middle.side)] = "door";
        }
        return { ...level, terrain, walls };
      }

      walls[wallKey(doorX, doorY + 1, "h")] = "door";

      if (shape === "tower") {
        // Винтовая лестница в одну клетку, у стены и подальше от двери:
        // прямой марш в круглую башню не вписывается.
        const cx = (box.left + box.right + 1) / 2;
        const cy = (box.top + box.bottom + 1) / 2;
        const score = (c: [number, number]) =>
          Math.hypot(c[0] + 0.5 - cx, c[1] + 0.5 - cy) - (doorY - c[1]) * 0.35;
        const spiral = floor.reduce((best, cell) => (score(cell) > score(best) ? cell : best));
        put(spiral[0], spiral[1], "spiral");
      } else {
        // Прямой марш в одну-две клетки у дальней от двери стены, вдоль неё,
        // чтобы не резать комнату пополам.
        const minY = floor.reduce((best, c) => Math.min(best, c[1]), Infinity);
        const far = floor
          .filter((c) => c[1] === minY)
          .reduce((best, c) => (c[0] > best[0] ? c : best));
        put(far[0], far[1], "stairs");
        if (h >= 3 && inside(far[0], far[1] + 1)) put(far[0], far[1] + 1, "stairs");
      }

      return { ...level, terrain, walls };
    },
    now,
  );
}

/** Прямоугольный дом — частый случай, отдельным именем ради удобства. */
export function drawRoom(
  state: MapsState,
  id: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  now?: string,
): MapsState {
  return drawBuilding(state, id, "room", x0, y0, x1, y1, now);
}

/** Круглая башня. */
export function drawTower(
  state: MapsState,
  id: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  now?: string,
): MapsState {
  return drawBuilding(state, id, "tower", x0, y0, x1, y1, now);
}

/** Подложка карты: своя картинка под сеткой. */
export function setBackground(
  state: MapsState,
  id: string,
  background: MapBackground | null,
  now?: string,
): MapsState {
  return mapMap(state, id, (m) => ({ ...m, background }), now);
}

export function updateBackground(
  state: MapsState,
  id: string,
  patch: Partial<Omit<MapBackground, "url">>,
  now?: string,
): MapsState {
  return mapMap(
    state,
    id,
    (m) =>
      m.background ? { ...m, background: { ...m.background, ...patch } } : m,
    now,
  );
}

export function clearTerrain(
  state: MapsState,
  id: string,
  now?: string,
): MapsState {
  return mapLevel(
    state,
    id,
    (level) =>
      Object.keys(level.terrain).length > 0 ? { ...level, terrain: {} } : level,
    now,
  );
}

export function resizeMap(
  state: MapsState,
  id: string,
  cols: number,
  rows: number,
  now?: string,
): MapsState {
  return mapMap(
    state,
    id,
    (m) => {
      const next: BattleMap = {
        ...m,
        cols: clampInt(cols, MIN_COLS, MAX_COLS, m.cols),
        rows: clampInt(rows, MIN_ROWS, MAX_ROWS, m.rows),
      };
      // Каждый этаж переносится сам по себе: у них своя местность, свои
      // стены и свой туман, и подрезать их надо по отдельности.
      const levels = m.levels.map((source) => {
        const terrain: Record<string, Terrain> = {};
        for (const [key, value] of Object.entries(source.terrain)) {
          const [xs, ys] = key.split(",");
          const x = Number(xs);
          const y = Number(ys);
          // Клетки за новой границей отбрасываем, иначе они «всплывут» при
          // обратном увеличении поля.
          if (x < next.cols && y < next.rows) terrain[key] = value;
        }

        // Туман хранится построчно, поэтому при смене ширины его надо
        // переложить клетка в клетку, а не обрезать строку.
        let fog = "";
        if (source.fog) {
          const chars: string[] = [];
          for (let y = 0; y < next.rows; y++) {
            for (let x = 0; x < next.cols; x++) {
              const inside = x < m.cols && y < m.rows;
              chars.push(
                inside && source.fog.charAt(y * m.cols + x) === "1" ? "1" : "0",
              );
            }
          }
          fog = fogFromChars(chars);
        }

        return {
          ...source,
          terrain,
          fog,
          // Предметы за новой границей отбрасываем по той же причине, что и
          // клетки местности: иначе они всплывут при обратном увеличении поля.
          props: source.props.filter((p) => p.x < next.cols && p.y < next.rows),
          walls: normalizeWalls(source.walls, next.cols, next.rows),
        };
      });

      return {
        ...next,
        levels,
        tokens: next.tokens.map((t) => ({
          ...t,
          ...clampToken(next, t.x, t.y, t.size),
        })),
      };
    },
    now,
  );
}

export function addToken(
  state: MapsState,
  mapId: string,
  input: {
    name: string;
    kind?: TokenKind;
    size?: TokenSize;
    x?: number;
    y?: number;
    combatantId?: string | null;
    icon?: string | null;
    color?: string | null;
    avatar?: string | null;
    art?: string | null;
    hp?: number;
    hpMax?: number;
  },
  options: { id?: string; now?: string } = {},
): MapsState {
  return mapMap(
    state,
    mapId,
    (m) => {
      const size = input.size ?? "medium";
      const spot = clampToken(m, input.x ?? 0, input.y ?? 0, size);
      const token: MapToken = {
        id: options.id ?? newMapId(),
        name: (input.name ?? "Фишка").trim() || "Фишка",
        kind: input.kind ?? "foe",
        size,
        x: spot.x,
        y: spot.y,
        combatantId: input.combatantId ?? null,
        icon: input.icon ?? null,
        color: input.color ?? null,
        avatar: input.avatar ?? null,
        art: input.art ?? null,
        hp: input.hp,
        hpMax: input.hpMax,
        // Фишка появляется на том этаже, который мастер сейчас видит.
        level: m.level,
      };
      return { ...m, tokens: [...m.tokens, token] };
    },
    options.now,
  );
}

export function moveToken(
  state: MapsState,
  mapId: string,
  tokenId: string,
  x: number,
  y: number,
  now?: string,
): MapsState {
  return mapMap(
    state,
    mapId,
    (m) => {
      const token = m.tokens.find((t) => t.id === tokenId);
      if (!token) return m;
      const spot = clampToken(m, x, y, token.size);
      if (spot.x === token.x && spot.y === token.y) return m;
      return {
        ...m,
        tokens: m.tokens.map((t) => (t.id === tokenId ? { ...t, ...spot } : t)),
      };
    },
    now,
  );
}

export function updateToken(
  state: MapsState,
  mapId: string,
  tokenId: string,
  patch: Partial<
    Pick<
      MapToken,
      | "name"
      | "kind"
      | "size"
      | "dead"
      | "icon"
      | "color"
      | "avatar"
      | "art"
      | "hp"
      | "hpMax"
    >
  >,
  now?: string,
): MapsState {
  return mapMap(
    state,
    mapId,
    (m) => {
      const token = m.tokens.find((t) => t.id === tokenId);
      if (!token) return m;
      const next: MapToken = { ...token, ...patch };
      // Смена размера может вытолкнуть фишку за край — возвращаем на поле.
      const spot = clampToken(m, next.x, next.y, next.size);
      return {
        ...m,
        tokens: m.tokens.map((t) =>
          t.id === tokenId ? { ...next, ...spot } : t,
        ),
      };
    },
    now,
  );
}

/**
 * Урон и лечение фишки прямо на карте: мастер ведёт противников, не переключаясь
 * в трекер. При нуле хитов фишка сама помечается павшей, при лечении — оживает.
 */
export function damageToken(
  state: MapsState,
  mapId: string,
  tokenId: string,
  amount: number,
  now?: string,
): MapsState {
  const delta = Math.round(amount);
  if (!Number.isFinite(delta) || delta === 0) return state;
  return mapMap(
    state,
    mapId,
    (m) => {
      const token = m.tokens.find((t) => t.id === tokenId);
      if (!token || typeof token.hp !== "number") return m;
      const max = typeof token.hpMax === "number" ? token.hpMax : token.hp;
      const hp = Math.max(0, Math.min(max, token.hp - delta));
      if (hp === token.hp) return m;
      return {
        ...m,
        tokens: m.tokens.map((t) =>
          t.id === tokenId ? { ...t, hp, dead: hp <= 0 } : t,
        ),
      };
    },
    now,
  );
}

export function removeToken(
  state: MapsState,
  mapId: string,
  tokenId: string,
  now?: string,
): MapsState {
  return mapMap(
    state,
    mapId,
    (m) =>
      m.tokens.some((t) => t.id === tokenId)
        ? { ...m, tokens: m.tokens.filter((t) => t.id !== tokenId) }
        : m,
    now,
  );
}

export function clearTokens(
  state: MapsState,
  mapId: string,
  now?: string,
): MapsState {
  return mapMap(
    state,
    mapId,
    (m) => (m.tokens.length > 0 ? { ...m, tokens: [] } : m),
    now,
  );
}

/**
 * Полная замена набора фишек. Нужна синхронизации с трекером: там фишки
 * пересчитываются целиком, а не по одной.
 */
export function replaceTokens(
  state: MapsState,
  mapId: string,
  tokens: MapToken[],
  now?: string,
): MapsState {
  return mapMap(
    state,
    mapId,
    (m) => (m.tokens === tokens ? m : { ...m, tokens }),
    now,
  );
}

export function removeMap(state: MapsState, id: string): MapsState {
  const maps = state.maps.filter((m) => m.id !== id);
  return { maps, currentId: state.currentId === id ? null : state.currentId };
}

export function setCurrentMap(state: MapsState, id: string | null): MapsState {
  if (id !== null && !state.maps.some((m) => m.id === id)) return state;
  return { ...state, currentId: id };
}

export function getCurrentMap(state: MapsState): BattleMap | null {
  if (!state.currentId) return null;
  return state.maps.find((m) => m.id === state.currentId) ?? null;
}

export function sortedMaps(state: MapsState): BattleMap[] {
  return [...state.maps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function mapsForCampaign(
  state: MapsState,
  campaignId: string | null,
): BattleMap[] {
  return sortedMaps(state).filter((m) => m.campaignId === campaignId);
}

/**
 * Расстояние между клетками по правилам PF2e: каждый второй диагональный шаг
 * считается за два. Возвращает расстояние в футах.
 */
export function distanceFeet(
  map: BattleMap,
  a: { x: number; y: number },
  b: { x: number; y: number },
): number {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  const diagonals = Math.min(dx, dy);
  const straight = Math.abs(dx - dy);
  // Первая диагональ — 1 клетка, вторая — 2, третья — 1 и так далее.
  const diagonalCost = Math.floor(diagonals / 2) * 3 + (diagonals % 2);
  return (diagonalCost + straight) * map.cellFeet;
}

/* ------------------------------------------------------------------ */
/* Хранение                                                            */
/* ------------------------------------------------------------------ */

function normalizeToken(raw: unknown): MapToken | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Partial<MapToken>;
  if (typeof t.id !== "string" || !t.id) return null;
  const size: TokenSize =
    t.size && t.size in TOKEN_SIZE_CELLS ? (t.size as TokenSize) : "medium";
  const kind: TokenKind =
    t.kind && t.kind in TOKEN_KIND_LABEL ? (t.kind as TokenKind) : "foe";
  const avatar =
    typeof t.avatar === "string" && t.avatar.startsWith("data:image/")
      ? t.avatar
      : null;
  return {
    id: t.id,
    name: typeof t.name === "string" && t.name ? t.name : "Фишка",
    kind,
    size,
    x: clampInt(t.x, 0, MAX_COLS, 0),
    y: clampInt(t.y, 0, MAX_ROWS, 0),
    combatantId: typeof t.combatantId === "string" ? t.combatantId : null,
    dead: t.dead === true,
    level: clampInt(t.level, 0, MAX_LEVELS - 1, 0),
    icon: typeof t.icon === "string" && tokenGlyph(t.icon) ? t.icon : null,
    color: typeof t.color === "string" ? t.color : null,
    avatar,
    // Ключ портрета: если набор в этой сборке его не знает, фишка просто
    // нарисуется кружком, а ключ сохранится — вдруг картинка приедет позже.
    art: typeof t.art === "string" && t.art ? t.art : null,
    hp:
      typeof t.hp === "number" && Number.isFinite(t.hp)
        ? Math.round(t.hp)
        : undefined,
    hpMax:
      typeof t.hpMax === "number" && Number.isFinite(t.hpMax)
        ? Math.round(t.hpMax)
        : undefined,
  };
}

/** Туман приводим к нужной длине и только к символам «0» и «1». */
function normalizeFog(raw: unknown, size: number): string {
  if (typeof raw !== "string" || raw.length === 0) return "";
  let out = "";
  let hidden = false;
  for (let i = 0; i < size; i++) {
    const bit = raw.charAt(i) === "1" ? "1" : "0";
    if (bit === "1") hidden = true;
    out += bit;
  }
  return hidden ? out : "";
}

/** Подложка принимается только настоящей картинкой и с разумными числами. */
function normalizeBackground(raw: unknown): MapBackground | null {
  if (!raw || typeof raw !== "object") return null;
  const bg = raw as Partial<MapBackground>;
  if (typeof bg.url !== "string" || !bg.url.startsWith("data:image/"))
    return null;
  const num = (value: unknown, min: number, max: number, fallback: number) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };
  return {
    url: bg.url,
    scale: num(bg.scale, 0.1, 6, 1),
    offsetX: num(bg.offsetX, -200, 200, 0),
    offsetY: num(bg.offsetY, -200, 200, 0),
    opacity: num(bg.opacity, 0.05, 1, 1),
  };
}

/** Оставляет только известные типы местности внутри границ поля. */
function normalizeTerrain(
  raw: unknown,
  cols: number,
  rows: number,
): Record<string, Terrain> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, Terrain> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== "string" || !(value in TERRAIN)) continue;
    const [xs, ys] = key.split(",");
    const x = Number(xs);
    const y = Number(ys);
    if (!Number.isInteger(x) || !Number.isInteger(y)) continue;
    if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
    out[cellKey(x, y)] = value as Terrain;
  }
  return out;
}

/** Разбор стен из хранилища: карты прежних версий их не имеют. */
function normalizeWalls(
  raw: unknown,
  cols: number,
  rows: number,
): Record<string, WallKind> {
  if (!raw || typeof raw !== "object") return {};
  const out: Record<string, WallKind> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== "string" || !(value in WALL_LABEL)) continue;
    const [xs, ys, side] = key.split(",");
    const x = Number(xs);
    const y = Number(ys);
    if (!Number.isInteger(x) || !Number.isInteger(y)) continue;
    if (side !== "h" && side !== "v") continue;
    // Крайние рёбра карты записываются на клетку за границей: правая стена
    // поля — это левое ребро несуществующей клетки с x = cols.
    if (x < 0 || y < 0) continue;
    if (side === "v" ? x > cols : x >= cols) continue;
    if (side === "h" ? y > rows : y >= rows) continue;
    out[key] = value as WallKind;
  }
  return out;
}

/** Разбор предметов из хранилища: карты прежних версий их просто не имеют. */
function normalizeProps(raw: unknown, cols: number, rows: number): MapProp[] {
  if (!Array.isArray(raw)) return [];
  const out: MapProp[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const prop = item as Partial<MapProp>;
    if (typeof prop.kind !== "string" || !(prop.kind in PROP_LABEL)) continue;
    const x = clampInt(prop.x, 0, cols - 1, 0);
    const y = clampInt(prop.y, 0, rows - 1, 0);
    out.push({
      id: typeof prop.id === "string" && prop.id ? prop.id : newPropId(),
      kind: prop.kind as PropKind,
      x,
      y,
    });
  }
  return out;
}

/**
 * Разбор этажей.
 *
 * Карты прежних версий этажей не знают: у них местность, стены и туман лежат
 * прямо на карте. Такая карта становится картой с одним этажом — переносить
 * приходится здесь, потому что читать старое хранилище больше некому.
 */
function normalizeLevels(
  raw: Record<string, unknown>,
  cols: number,
  rows: number,
): MapLevel[] {
  const readLevel = (source: Record<string, unknown>, index: number): MapLevel => ({
    name:
      typeof source.name === "string" && source.name
        ? source.name
        : `Этаж ${index + 1}`,
    terrain: normalizeTerrain(source.terrain, cols, rows),
    baseTerrain:
      typeof source.baseTerrain === "string" && source.baseTerrain in TERRAIN
        ? (source.baseTerrain as Terrain)
        : "floor",
    walls: normalizeWalls(source.walls, cols, rows),
    props: normalizeProps(source.props, cols, rows),
    fog: normalizeFog(source.fog, cols * rows),
  });

  const stored = raw.levels;
  if (Array.isArray(stored) && stored.length > 0) {
    const levels = stored
      .filter((l) => !!l && typeof l === "object")
      .map((l, index) => readLevel(l as Record<string, unknown>, index));
    if (levels.length > 0) return levels;
  }

  // Старая карта: всё, что лежало на ней самой, становится первым этажом.
  return [readLevel(raw, 0)];
}

export function normalizeMapsState(raw: unknown): MapsState {
  const base = emptyMapsState();
  if (!raw || typeof raw !== "object") return base;

  const input = raw as Partial<MapsState>;
  if (!Array.isArray(input.maps)) return base;

  const maps: BattleMap[] = input.maps
    .filter((m): m is BattleMap => !!m && typeof m === "object" && !!m.id)
    .map((m) => {
      const cols = clampInt(m.cols, MIN_COLS, MAX_COLS, DEFAULT_COLS);
      const rows = clampInt(m.rows, MIN_ROWS, MAX_ROWS, DEFAULT_ROWS);
      const map: BattleMap = {
        id: String(m.id),
        campaignId: typeof m.campaignId === "string" ? m.campaignId : null,
        name: typeof m.name === "string" && m.name ? m.name : "Карта",
        cols,
        rows,
        cellFeet: clampInt(m.cellFeet, 1, 100, 5),
        levels: normalizeLevels(m as unknown as Record<string, unknown>, cols, rows),
        level: 0,
        background: normalizeBackground(m.background),
        tokens: [],
        createdAt: typeof m.createdAt === "string" ? m.createdAt : nowIso(),
        updatedAt: typeof m.updatedAt === "string" ? m.updatedAt : nowIso(),
      };
      map.level = clampInt(
        (m as Partial<BattleMap>).level,
        0,
        map.levels.length - 1,
        0,
      );
      const tokens = Array.isArray(m.tokens)
        ? (m.tokens.map(normalizeToken).filter(Boolean) as MapToken[])
        : [];
      map.tokens = tokens.map((t) => ({
        ...t,
        ...clampToken(map, t.x, t.y, t.size),
      }));
      return map;
    });

  const currentId =
    typeof input.currentId === "string" &&
    maps.some((m) => m.id === input.currentId)
      ? input.currentId
      : null;

  return { maps, currentId };
}

/* ------------------------------------------------------------------ */
/* Подписка для useSyncExternalStore                                   */
/* ------------------------------------------------------------------ */

const listeners = new Set<() => void>();

let snapshotRaw: string | null = null;
let snapshotValue: MapsState = emptyMapsState();

const SERVER_SNAPSHOT: MapsState = emptyMapsState();

export function getMapsSnapshot(): MapsState {
  try {
    const raw = window.localStorage.getItem(MAPS_KEY);
    if (raw === snapshotRaw) return snapshotValue;
    snapshotRaw = raw;
    snapshotValue = raw
      ? normalizeMapsState(JSON.parse(raw))
      : emptyMapsState();
    return snapshotValue;
  } catch {
    return snapshotValue;
  }
}

export function getMapsServerSnapshot(): MapsState {
  return SERVER_SNAPSHOT;
}

export function subscribeMaps(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === MAPS_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveMaps(state: MapsState): void {
  try {
    window.localStorage.setItem(MAPS_KEY, JSON.stringify(state));
  } catch {
    //
  }
  // Карты уезжают на сервер вместе с остальным: без этого они жили бы только
  // на том компьютере, где нарисованы, и пропали бы вместе с ним.
  touch(MAPS_KEY);
  for (const listener of listeners) listener();
}

export function loadMaps(): MapsState {
  try {
    const raw = window.localStorage.getItem(MAPS_KEY);
    return raw ? normalizeMapsState(JSON.parse(raw)) : emptyMapsState();
  } catch {
    return emptyMapsState();
  }
}
