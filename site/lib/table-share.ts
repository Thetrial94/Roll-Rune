/**
 * Стол: карта, которую мастер показывает игрокам.
 *
 * Мастер ведёт игру за своим компьютером, игроки сидят за своими. Карта нужна
 * всем, но не одна и та же: у мастера на ней засады, заготовки и хиты
 * противников, а игрокам положено видеть только то, что видят их герои.
 * Поэтому наружу уходит не карта мастера, а её выжимка.
 *
 * Выжимка делается здесь, а не на экране игрока: спрятанное на клиенте можно
 * посмотреть в отладчике, и засада перестала бы быть засадой.
 *
 * Код приглашения короткий и произносимый вслух: за столом его диктуют,
 * а не пересылают. Он же служит адресом — чужую карту без кода не найти.
 */

import { healthBand, type HealthBand } from "@/lib/battle";
import { isTokenHidden } from "@/lib/map-export";
import { activeLevel, tokensOnLevel, type BattleMap, type MapToken } from "@/lib/map-store";

/** Буквы и цифры без похожих друг на друга: ноль и «О», единица и «I». */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const CODE_LENGTH = 6;

export function newTableCode(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    out += ALPHABET[Math.floor(random() * ALPHABET.length)];
  }
  return out;
}

export function normalizeTableCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, CODE_LENGTH);
}

export function isTableCode(raw: string): boolean {
  const code = normalizeTableCode(raw);
  return code.length === CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c));
}

export interface TableSnapshot {
  /** Карта в том виде, в каком её можно показать игрокам. */
  map: BattleMap;
  /** Когда мастер выложил её в последний раз. */
  at: string;
  /** Название кампании — чтобы игрок видел, к какому столу он подключился. */
  title?: string;
  /** Ход боя: очередь, раунд и чей сейчас ход. Нет боя — поля нет. */
  battle?: TableBattle;
  /**
   * Область заклинания, поставленная мастером. Игрокам она нужна не меньше:
   * спор «я в конусе или нет» и есть то, ради чего фигуру рисуют.
   */
  area?: TableArea;
}

export interface TableArea {
  shape: string;
  feet: number;
  origin: { x: number; y: number };
  towards: { x: number; y: number };
}

/**
 * Участник боя глазами игрока.
 *
 * У своих хиты точные — партия знает, кому плохо. У противников вместо чисел
 * ступень («Ранен», «При смерти»): точные хиты — сведения мастера, и вырезаны
 * они здесь, а не на экране игрока, по той же причине, что и спрятанные фишки.
 */
export interface TableCombatant {
  id: string;
  name: string;
  side: "player" | "foe" | "hazard";
  initiative: number | null;
  dead: boolean;
  /** Только у своих. */
  hp?: number;
  hpMax?: number;
  /** Только у противников: ступень вместо чисел. */
  band?: HealthBand;
  conditions: { key?: string; name: string; value?: number; rounds?: number }[];
}

export interface TableBattle {
  title: string;
  round: number;
  turnIndex: number;
  order: TableCombatant[];
}

/** Хиты противника — сведения мастера: игрок узнаёт о них по описанию боя. */
function keepsHp(token: MapToken): boolean {
  return token.kind === "player" || token.kind === "ally";
}

/**
 * Что видят игроки.
 *
 * Фишки, целиком накрытые туманом, вырезаются вместе с именами: раз герои их
 * не видят, то и в данных их быть не должно.
 *
 * Картинки убираются по другой причине — они тяжёлые: подложка и аватарки
 * лежат как data:URL, и с ними выжимка не поместилась бы в документ. Местность
 * рисуется на стороне игрока тем же кодом, что и у мастера, поэтому карта
 * выглядит одинаково и без пересылки картинок.
 */
export function playerSnapshot(
  map: BattleMap,
  at: string,
  title?: string,
  battle?: TableBattle,
  area?: TableArea
): TableSnapshot {
  const visible = tokensOnLevel(map)
    .filter((token) => !isTokenHidden(map, token))
    .map((token) => {
      const shown: MapToken = { ...token, avatar: null, level: 0 };
      if (!keepsHp(token)) {
        delete shown.hp;
        delete shown.hpMax;
      }
      // Фишка зовётся так же, как участник в очереди. Иначе имя, скрытое в
      // очереди, всё равно уезжало бы на карту: на фишке стоит первая буква
      // имени, и «Т» вместо «П» выдаёт тролля не хуже подписи.
      const inBattle = token.combatantId
        ? battle?.order.find((c) => c.id === token.combatantId)
        : undefined;
      if (inBattle) shown.name = inBattle.name;
      delete shown.combatantId;
      return shown;
    });

  // Этажи, кроме показанного, игрокам не нужны: они видят тот, где идёт бой.
  const level = activeLevel(map);

  return {
    map: {
      ...map,
      background: null,
      levels: [level],
      level: 0,
      tokens: visible,
    },
    at,
    ...(title ? { title } : {}),
    ...(battle ? { battle } : {}),
    ...(area ? { area } : {}),
  };
}

/** Участник боя мастера — ровно те поля, что нужны для выжимки. */
export interface TrackerCombatantLike {
  id: string;
  name: string;
  kind: string;
  initiative: number | null;
  hp: number;
  hpMax: number;
  dead: boolean;
  conditions?: { key?: string; name: string; value?: number; rounds?: number }[];
  /** Имя открыто игрокам. У существ и опасностей — только по решению мастера. */
  revealed?: boolean;
}

/**
 * Как участника зовут на столе игроков.
 *
 * Своих зовут своими именами: их игроки и так знают. Существо и опасность,
 * пока мастер не открыл имя, значатся «Противник N» и «Опасность N» — с
 * собственной сквозной нумерацией, чтобы по номеру нельзя было пересчитать,
 * сколько именно гоблинов в бою и который из них какой.
 *
 * Раньше стол показывал имя и инициативу противника сразу, ещё до того как
 * партия хоть что-то о нём узнала. Скрытые броски мастер уже имел, а имя
 * тролля выдавало тролля.
 */
export function playerNames(
  order: TrackerCombatantLike[]
): Record<string, string> {
  const counts = { foe: 0, hazard: 0 };
  const names: Record<string, string> = {};
  for (const c of order) {
    const hazard = c.kind === "hazard";
    if (c.kind === "player" || c.revealed) {
      names[c.id] = c.name;
      continue;
    }
    if (hazard) {
      counts.hazard += 1;
      names[c.id] = `Опасность ${counts.hazard}`;
    } else {
      counts.foe += 1;
      names[c.id] = `Противник ${counts.foe}`;
    }
  }
  return names;
}

/**
 * Ход боя глазами игроков: очередь, раунд и состояния.
 *
 * Раньше бой игрока и бой мастера жили порознь: мастер вёл свою очередь, игрок
 * свою, и за столом их сверяли голосом. Теперь очередь одна — мастерская, — а
 * точные хиты противников по-прежнему остаются у мастера.
 */
export function playerBattle(
  title: string,
  round: number,
  turnIndex: number,
  order: TrackerCombatantLike[]
): TableBattle {
  const names = playerNames(order);
  return {
    title,
    round,
    turnIndex,
    order: order.map((c) => {
      const side: TableCombatant["side"] =
        c.kind === "player" ? "player" : c.kind === "hazard" ? "hazard" : "foe";
      const base: TableCombatant = {
        id: c.id,
        name: names[c.id] ?? c.name,
        side,
        initiative: c.initiative,
        dead: !!c.dead,
        conditions: c.conditions ?? [],
      };
      if (side === "player") {
        return { ...base, hp: c.hp, hpMax: c.hpMax };
      }
      return { ...base, band: healthBand(c.hp, c.hpMax) };
    }),
  };
}

const BANDS: HealthBand[] = [
  "unharmed",
  "scratched",
  "wounded",
  "bloodied",
  "critical",
  "down",
];

const AREA_SHAPES = [
  "burst",
  "emanation",
  "cone",
  "line",
  "cylinder",
  "wall",
];

function parsePoint(raw: unknown): { x: number; y: number } | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as { x?: unknown; y?: unknown };
  if (typeof p.x !== "number" || typeof p.y !== "number") return null;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  return { x: p.x, y: p.y };
}

/** Разбор области из выжимки. */
function parseArea(raw: unknown): TableArea | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const a = raw as Partial<TableArea>;
  if (typeof a.shape !== "string" || !AREA_SHAPES.includes(a.shape)) {
    return undefined;
  }
  if (typeof a.feet !== "number" || !(a.feet > 0)) return undefined;
  const origin = parsePoint(a.origin);
  const towards = parsePoint(a.towards);
  if (!origin || !towards) return undefined;
  return { shape: a.shape, feet: a.feet, origin, towards };
}

/** Разбор боя из выжимки: чужим данным верить нельзя. */
function parseBattle(raw: unknown): TableBattle | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const data = raw as Partial<TableBattle>;
  if (!Array.isArray(data.order)) return undefined;
  const order: TableCombatant[] = [];
  for (const item of data.order) {
    const c = item as Partial<TableCombatant>;
    if (typeof c.id !== "string" || typeof c.name !== "string") continue;
    const side =
      c.side === "player" || c.side === "foe" || c.side === "hazard"
        ? c.side
        : "foe";
    order.push({
      id: c.id,
      name: c.name,
      side,
      initiative: typeof c.initiative === "number" ? c.initiative : null,
      dead: c.dead === true,
      ...(typeof c.hp === "number" ? { hp: c.hp } : {}),
      ...(typeof c.hpMax === "number" ? { hpMax: c.hpMax } : {}),
      ...(c.band && BANDS.includes(c.band) ? { band: c.band } : {}),
      conditions: Array.isArray(c.conditions)
        ? c.conditions.filter(
            (
              x
            ): x is {
              key?: string;
              name: string;
              value?: number;
              rounds?: number;
            } => !!x && typeof (x as { name?: unknown }).name === "string"
          )
        : [],
    });
  }
  return {
    title: typeof data.title === "string" ? data.title : "Бой",
    round: typeof data.round === "number" && data.round > 0 ? data.round : 1,
    turnIndex:
      typeof data.turnIndex === "number" && data.turnIndex >= 0
        ? Math.min(data.turnIndex, Math.max(0, order.length - 1))
        : 0,
    order,
  };
}

/** Разбор выжимки, пришедшей с сервера: чужим данным верить нельзя. */
export function parseSnapshot(raw: string): TableSnapshot | null {
  try {
    const data = JSON.parse(raw) as Partial<TableSnapshot>;
    const map = data?.map as BattleMap | undefined;
    if (!map || typeof map !== "object") return null;
    if (typeof map.cols !== "number" || typeof map.rows !== "number") return null;
    if (!Array.isArray(map.levels) || map.levels.length === 0) return null;
    return {
      map: { ...map, tokens: Array.isArray(map.tokens) ? map.tokens : [] },
      at: typeof data.at === "string" ? data.at : new Date().toISOString(),
      ...(typeof data.title === "string" ? { title: data.title } : {}),
      ...((): { battle?: TableBattle } => {
        const battle = parseBattle(data.battle);
        return battle ? { battle } : {};
      })(),
      ...((): { area?: TableArea } => {
        const area = parseArea(data.area);
        return area ? { area } : {};
      })(),
    };
  } catch {
    return null;
  }
}
