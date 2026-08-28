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
  /** Хиты — мастер ведёт противников прямо на карте. */
  hp?: number;
  hpMax?: number;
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
  | "deep"
  | "swamp"
  | "ice"
  | "bush"
  | "tree";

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
  floor: { label: "Пол", fill: "#d8cbb6" },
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
    label: "Стена",
    fill: "#4a4038",
    blocks: true,
    blocksSight: true,
    note: "Непроходима и перекрывает обзор",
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
    note: "Переход между уровнями",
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
  "floor",
  "grass",
  "sand",
  "snow",
  "road",
  "stairs",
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
  "door",
  "doorOpen",
  "window",
  "lava",
  "pit",
].filter((type, index, all) => all.indexOf(type) === index) as Terrain[];

export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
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
   * Местность по клеткам: ключ «x,y» → тип. Хранится разреженно, обычный пол
   * не записывается — так карта 60×60 занимает считаные килобайты.
   */
  terrain: Record<string, Terrain>;
  /** Общий фон карты, когда клетка ничем не закрашена. */
  baseTerrain: Terrain;
  /**
   * Туман войны: по символу на клетку, «1» — скрыта, «0» — открыта, порядок
   * построчный. Строкой, а не списком ключей: поле 60×60 занимает 3,6 КБ
   * вместо десятков. Пустая строка означает, что скрытого нет вовсе.
   */
  fog: string;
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
  if (!map.fog) return false;
  const i = fogIndex(map, x, y);
  return map.fog.charAt(i) === "1";
}

export function fogCount(map: BattleMap): number {
  let count = 0;
  for (const ch of map.fog) if (ch === "1") count++;
  return count;
}

/** Строка тумана нужной длины: короткую дополняем открытыми клетками. */
function fogChars(map: BattleMap): string[] {
  const size = map.cols * map.rows;
  const chars = new Array<string>(size);
  for (let i = 0; i < size; i++)
    chars[i] = map.fog.charAt(i) === "1" ? "1" : "0";
  return chars;
}

function fogFromChars(chars: string[]): string {
  return chars.includes("1") ? chars.join("") : "";
}

/** Тип местности в клетке с учётом общего фона. */
export function terrainAt(map: BattleMap, x: number, y: number): Terrain {
  return map.terrain[cellKey(x, y)] ?? map.baseTerrain;
}

export function isDifficult(map: BattleMap, x: number, y: number): boolean {
  return TERRAIN[terrainAt(map, x, y)].difficult === true;
}

export function isBlocked(map: BattleMap, x: number, y: number): boolean {
  return TERRAIN[terrainAt(map, x, y)].blocks === true;
}

/** Перекрывает ли клетка обзор: сквозь окно и открытую дверь видно. */
export function blocksSight(map: BattleMap, x: number, y: number): boolean {
  return TERRAIN[terrainAt(map, x, y)].blocksSight === true;
}

/** Двери переключаются нажатием прямо на карте. */
export function isDoor(type: Terrain): boolean {
  return type === "door" || type === "doorOpen";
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
  build: (
    cols: number,
    rows: number,
  ) => {
    baseTerrain: Terrain;
    terrain: Record<string, Terrain>;
  };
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
    hint: "Стены по краю, внутренняя перегородка с дверью, обломки",
    build: (cols, rows) => {
      const cells: Record<string, Terrain> = {};
      border(cells, cols, rows, "wall");
      const wallX = Math.floor(cols / 2);
      for (let y = 1; y < rows - 1; y++) cells[cellKey(wallX, y)] = "wall";
      cells[cellKey(wallX, Math.floor(rows / 2))] = "door";
      for (let y = 1; y < rows - 1; y++) {
        for (let x = 1; x < cols - 1; x++) {
          if (x === wallX) continue;
          if (noise(x, y, 7) > 0.9) cells[cellKey(x, y)] = "rubble";
        }
      }
      return { baseTerrain: "floor", terrain: cells };
    },
  },
  {
    key: "cave",
    label: "Пещера",
    hint: "Неровные стены, россыпь камней, подземное озерцо",
    build: (cols, rows) => {
      const cells: Record<string, Terrain> = {};
      border(cells, cols, rows, "wall");
      for (let y = 1; y < rows - 1; y++) {
        for (let x = 1; x < cols - 1; x++) {
          const edge =
            Math.min(x, cols - 1 - x, y, rows - 1 - y) / Math.max(cols, rows);
          const n = noise(x, y, 3) + (0.25 - edge);
          if (n > 0.78) cells[cellKey(x, y)] = "wall";
          else if (n > 0.68) cells[cellKey(x, y)] = "rubble";
          else if (noise(x, y, 11) > 0.93) cells[cellKey(x, y)] = "water";
        }
      }
      return { baseTerrain: "floor", terrain: cells };
    },
  },
  {
    key: "forest",
    label: "Лес",
    hint: "Заросли и ручей поперёк поляны",
    build: (cols, rows) => {
      const cells: Record<string, Terrain> = {};
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (noise(x, y, 5) > 0.72) cells[cellKey(x, y)] = "forest";
        }
      }
      // Ручей: змейка сверху вниз, ширина в одну-две клетки.
      let streamX = Math.floor(cols / 3);
      for (let y = 0; y < rows; y++) {
        streamX = Math.min(
          cols - 2,
          Math.max(1, streamX + (noise(streamX, y, 13) > 0.5 ? 1 : -1)),
        );
        cells[cellKey(streamX, y)] = "water";
        if (noise(streamX, y, 17) > 0.6)
          cells[cellKey(streamX + 1, y)] = "water";
      }
      return { baseTerrain: "grass", terrain: cells };
    },
  },
  {
    key: "town",
    label: "Городская улица",
    hint: "Перекрёсток дорог и дома по углам",
    build: (cols, rows) => {
      const cells: Record<string, Terrain> = {};
      const roadX = Math.floor(cols / 2);
      const roadY = Math.floor(rows / 2);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const onRoad = Math.abs(x - roadX) <= 1 || Math.abs(y - roadY) <= 1;
          if (onRoad) {
            cells[cellKey(x, y)] = "floor";
            continue;
          }
          // Дома: прямоугольники со стенами по периметру.
          const bx = x < roadX ? x : cols - 1 - x;
          const by = y < roadY ? y : rows - 1 - y;
          const insideBuilding = bx >= 1 && by >= 1;
          const onBuildingEdge =
            insideBuilding &&
            (bx === 1 || by === 1 || bx === roadX - 2 || by === roadY - 2);
          if (onBuildingEdge) {
            // Через одну клетку в стене — окно: внутрь видно, пройти нельзя.
            const window = (x + y) % 4 === 0;
            cells[cellKey(x, y)] = window ? "window" : "wall";
          }
        }
      }
      // Двери в домах — по одной на каждый, к дороге.
      cells[cellKey(Math.max(1, roadX - 2), roadY - 2)] = "door";
      cells[cellKey(Math.min(cols - 2, roadX + 2), roadY - 2)] = "door";
      cells[cellKey(Math.max(1, roadX - 2), roadY + 2)] = "door";
      cells[cellKey(Math.min(cols - 2, roadX + 2), roadY + 2)] = "door";
      return { baseTerrain: "grass", terrain: cells };
    },
  },
  {
    key: "tavern",
    label: "Таверна",
    hint: "Здание с общим залом, комнатами, дверями и окнами",
    build: (cols, rows) => {
      const cells: Record<string, Terrain> = {};
      border(cells, cols, rows, "wall");

      // Окна по внешним стенам — через каждые три клетки.
      for (let x = 2; x < cols - 2; x += 3) {
        cells[cellKey(x, 0)] = "window";
        cells[cellKey(x, rows - 1)] = "window";
      }
      for (let y = 2; y < rows - 2; y += 3) {
        cells[cellKey(0, y)] = "window";
        cells[cellKey(cols - 1, y)] = "window";
      }

      // Вход с улицы.
      cells[cellKey(Math.floor(cols / 2), rows - 1)] = "door";

      // Перегородка с двумя комнатами в правой части.
      const wallX = Math.max(3, Math.floor(cols * 0.6));
      for (let y = 1; y < rows - 1; y++) cells[cellKey(wallX, y)] = "wall";
      const midY = Math.floor(rows / 2);
      for (let x = wallX; x < cols - 1; x++) cells[cellKey(x, midY)] = "wall";
      cells[cellKey(wallX, Math.floor(midY / 2))] = "door";
      cells[cellKey(wallX, midY + Math.max(1, Math.floor((rows - midY) / 2)))] =
        "door";

      // Очаг и столы в общем зале — как обломки, они труднопроходимы.
      for (let y = 2; y < rows - 2; y += 3) {
        for (let x = 2; x < wallX - 1; x += 3) {
          cells[cellKey(x, y)] = "rubble";
        }
      }
      return { baseTerrain: "floor", terrain: cells };
    },
  },
  {
    key: "crossing",
    label: "Переправа",
    hint: "Река поперёк карты и мост посередине",
    build: (cols, rows) => {
      const cells: Record<string, Terrain> = {};
      const riverY = Math.floor(rows / 2);
      for (let x = 0; x < cols; x++) {
        cells[cellKey(x, riverY - 1)] = "water";
        cells[cellKey(x, riverY)] = "water";
        cells[cellKey(x, riverY + 1)] = "water";
      }
      const bridgeX = Math.floor(cols / 2);
      for (let dy = -1; dy <= 1; dy++) {
        cells[cellKey(bridgeX, riverY + dy)] = "floor";
        cells[cellKey(bridgeX + 1, riverY + dy)] = "floor";
      }
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (Math.abs(y - riverY) <= 1) continue;
          if (noise(x, y, 23) > 0.88) cells[cellKey(x, y)] = "forest";
        }
      }
      return { baseTerrain: "grass", terrain: cells };
    },
  },
  {
    key: "volcano",
    label: "Вулкан",
    hint: "Потоки лавы и осыпи",
    build: (cols, rows) => {
      const cells: Record<string, Terrain> = {};
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const n = noise(x, y, 29);
          if (n > 0.9) cells[cellKey(x, y)] = "lava";
          else if (n > 0.78) cells[cellKey(x, y)] = "rubble";
          else if (n < 0.05) cells[cellKey(x, y)] = "pit";
        }
      }
      return { baseTerrain: "sand", terrain: cells };
    },
  },
  {
    key: "tundra",
    label: "Снежная пустошь",
    hint: "Снег, полыньи и валуны",
    build: (cols, rows) => {
      const cells: Record<string, Terrain> = {};
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const n = noise(x, y, 31);
          if (n > 0.93) cells[cellKey(x, y)] = "water";
          else if (n > 0.85) cells[cellKey(x, y)] = "rubble";
        }
      }
      return { baseTerrain: "snow", terrain: cells };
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
  const built = preset ? preset.build(cols, rows) : null;
  const map: BattleMap = {
    id: options.id ?? newMapId(),
    campaignId: input.campaignId ?? null,
    name:
      (input.name ?? preset?.label ?? "Новая карта").trim() || "Новая карта",
    cols,
    rows,
    cellFeet: clampInt(input.cellFeet ?? 5, 1, 100, 5),
    terrain: built?.terrain ?? {},
    baseTerrain: built?.baseTerrain ?? "floor",
    fog: "",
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
): MapsState {
  const preset = findPreset(presetKey);
  if (!preset) return state;
  return mapMap(
    state,
    id,
    (m) => {
      const built = preset.build(m.cols, m.rows);
      return { ...m, terrain: built.terrain, baseTerrain: built.baseTerrain };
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
  return mapMap(
    state,
    id,
    (m) => {
      if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return m;
      if (terrainAt(m, x, y) === type) return m;
      const terrain = { ...m.terrain };
      if (type === m.baseTerrain) delete terrain[cellKey(x, y)];
      else terrain[cellKey(x, y)] = type;
      return { ...m, terrain };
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
  return mapMap(
    state,
    id,
    (m) => {
      if (m.baseTerrain === type) return m;
      // Клетки, совпавшие с новым фоном, больше хранить незачем.
      const terrain: Record<string, Terrain> = {};
      for (const [key, value] of Object.entries(m.terrain)) {
        if (value !== type) terrain[key] = value;
      }
      return { ...m, baseTerrain: type, terrain };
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
  return mapMap(
    state,
    id,
    (m) => {
      if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return m;
      if (isHidden(m, x, y) === hidden) return m;
      const chars = fogChars(m);
      chars[y * m.cols + x] = hidden ? "1" : "0";
      return { ...m, fog: fogFromChars(chars) };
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
  return mapMap(
    state,
    id,
    (m) => {
      const fog = hidden ? "1".repeat(m.cols * m.rows) : "";
      return m.fog === fog ? m : { ...m, fog };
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
  return mapMap(
    state,
    id,
    (m) => {
      if (startX < 0 || startY < 0 || startX >= m.cols || startY >= m.rows)
        return m;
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
        queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }

      const fog = fogFromChars(chars);
      return fog === m.fog ? m : { ...m, fog };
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
  return mapMap(
    state,
    id,
    (m) => {
      const type = terrainAt(m, x, y);
      if (!isDoor(type)) return m;
      const next: Terrain = type === "door" ? "doorOpen" : "door";
      const terrain = { ...m.terrain };
      if (next === m.baseTerrain) delete terrain[cellKey(x, y)];
      else terrain[cellKey(x, y)] = next;
      return { ...m, terrain };
    },
    now,
  );
}

/**
 * Ставит здание: стены по периметру прямоугольника, пол внутри и дверь
 * посередине нижней стены. Так комната собирается одним движением, а не
 * закрашиванием каждой клетки.
 */
export function drawRoom(
  state: MapsState,
  id: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  now?: string,
): MapsState {
  return mapMap(
    state,
    id,
    (m) => {
      const left = Math.max(0, Math.min(x0, x1));
      const right = Math.min(m.cols - 1, Math.max(x0, x1));
      const top = Math.max(0, Math.min(y0, y1));
      const bottom = Math.min(m.rows - 1, Math.max(y0, y1));
      // Меньше трёх клеток по стороне — это уже не комната, а линия стены.
      if (right - left < 2 || bottom - top < 2) return m;

      const terrain = { ...m.terrain };
      const put = (x: number, y: number, type: Terrain) => {
        if (type === m.baseTerrain) delete terrain[cellKey(x, y)];
        else terrain[cellKey(x, y)] = type;
      };

      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const onEdge = x === left || x === right || y === top || y === bottom;
          put(x, y, onEdge ? "wall" : "floor");
        }
      }
      put(Math.floor((left + right) / 2), bottom, "door");
      return { ...m, terrain };
    },
    now,
  );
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
  return mapMap(
    state,
    id,
    (m) => (Object.keys(m.terrain).length > 0 ? { ...m, terrain: {} } : m),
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
      const terrain: Record<string, Terrain> = {};
      for (const [key, value] of Object.entries(next.terrain)) {
        const [xs, ys] = key.split(",");
        const x = Number(xs);
        const y = Number(ys);
        // Клетки за новой границей отбрасываем, иначе они «всплывут» при
        // обратном увеличении поля.
        if (x < next.cols && y < next.rows) terrain[key] = value;
      }

      // Туман хранится построчно, поэтому при смене ширины его надо переложить
      // клетка в клетку, а не обрезать строку.
      let fog = "";
      if (m.fog) {
        const chars: string[] = [];
        for (let y = 0; y < next.rows; y++) {
          for (let x = 0; x < next.cols; x++) {
            chars.push(
              x < m.cols && y < m.rows && isHidden(m, x, y) ? "1" : "0",
            );
          }
        }
        fog = fogFromChars(chars);
      }

      return {
        ...next,
        terrain,
        fog,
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
        hp: input.hp,
        hpMax: input.hpMax,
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
    icon: typeof t.icon === "string" && tokenGlyph(t.icon) ? t.icon : null,
    color: typeof t.color === "string" ? t.color : null,
    avatar,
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
        terrain: normalizeTerrain(m.terrain, cols, rows),
        baseTerrain:
          typeof m.baseTerrain === "string" && m.baseTerrain in TERRAIN
            ? (m.baseTerrain as Terrain)
            : "floor",
        fog: normalizeFog(m.fog, cols * rows),
        background: normalizeBackground(m.background),
        tokens: [],
        createdAt: typeof m.createdAt === "string" ? m.createdAt : nowIso(),
        updatedAt: typeof m.updatedAt === "string" ? m.updatedAt : nowIso(),
      };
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
