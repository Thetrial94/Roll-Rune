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
export function playerSnapshot(map: BattleMap, at: string, title?: string): TableSnapshot {
  const visible = tokensOnLevel(map)
    .filter((token) => !isTokenHidden(map, token))
    .map((token) => {
      const shown: MapToken = { ...token, avatar: null, level: 0 };
      if (!keepsHp(token)) {
        delete shown.hp;
        delete shown.hpMax;
      }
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
    };
  } catch {
    return null;
  }
}
