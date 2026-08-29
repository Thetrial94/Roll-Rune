/**
 * Портреты фишек, лежащие в сборке.
 *
 * У фишки на карте три вида облика, по старшинству: своя картинка, которую
 * мастер загрузил руками; портрет из набора; и, если ничего нет, кружок со
 * значком или первой буквой имени.
 *
 * Портрет — это короткий ключ, а не картинка: он весит десяток байт, поэтому
 * спокойно уезжает в синхронизацию и на стол игрокам, а сами файлы лежат в
 * каждой сборке. Своя картинка так не может — она хранится как data:URL и
 * остаётся на устройстве.
 *
 * Ключи существ совпадают с ключами записей бестиария (`goblin-warrior`,
 * `harpy`), поэтому фишка, поставленная из боя, находит свой портрет сама.
 * Ключи с приставкой `npc-` — люди и прочие народы: их в бестиарии нет,
 * это роли, и мастер выбирает их руками.
 */

import { TOKEN_ART_KEYS } from "@/lib/token-art-list";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";
import type { MapToken } from "@/lib/map-store";

export { TOKEN_ART_KEYS };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const KEYS = new Set(TOKEN_ART_KEYS);

export function hasTokenArt(key: string | null | undefined): boolean {
  return !!key && KEYS.has(key);
}

/** Адрес файла портрета. Пустая строка, если такого портрета нет. */
export function tokenArtUrl(key: string | null | undefined): string {
  return hasTokenArt(key) ? `${BASE}/tokens/${key}.webp` : "";
}

/**
 * Что рисовать в круге фишки. Своя картинка мастера главнее набора: её
 * выбирали осознанно.
 */
export function tokenImageUrl(token: {
  avatar?: string | null;
  art?: string | null;
}): string {
  if (token.avatar) return token.avatar;
  return tokenArtUrl(token.art);
}

/** Названия ролей, которых нет в бестиарии, — для выбора портрета. */
const NPC_LABEL: Record<string, string> = {
  "npc-bandit": "Разбойник",
  "npc-bandit-2": "Разбойник с тесаком",
  "npc-bandit-woman": "Разбойница",
  "npc-bandit-chief": "Главарь шайки",
  "npc-bandit-youth": "Молодой разбойник",
  "npc-guard": "Городской стражник",
  "npc-guard-woman": "Стражница",
  "npc-guard-captain": "Капитан стражи",
  "npc-mercenary": "Наёмник",
  "npc-mercenary-woman": "Наёмница",
  "npc-archer": "Лучник",
  "npc-knight": "Рыцарь",
  "npc-cultist": "Культист",
  "npc-cult-leader": "Глава культа",
  "npc-priest": "Жрец",
  "npc-mage": "Наёмный маг",
  "npc-thug": "Громила",
  "npc-assassin": "Убийца",
  "npc-scout": "Разведчик",
  "npc-pirate": "Пират",
  "npc-hunter": "Охотник",
  "npc-noble": "Дворянин",
  "npc-innkeeper": "Трактирщик",
  "npc-smith": "Кузнец",
  "npc-veteran": "Ветеран",
};

/** Человеческое название портрета: имя существа из бестиария или роли. */
export function tokenArtLabel(key: string): string {
  const creature = BESTIARY_CREATURES.find((c) => c.id === key);
  if (creature) return creature.name;
  return NPC_LABEL[key] ?? key;
}

/** Набор для выбора: сначала люди и прочие роли, потом существа по алфавиту. */
export function tokenArtGallery(): { key: string; label: string; npc: boolean }[] {
  return TOKEN_ART_KEYS.map((key) => ({
    key,
    label: tokenArtLabel(key),
    npc: key.startsWith("npc-"),
  })).sort((a, b) => {
    if (a.npc !== b.npc) return a.npc ? -1 : 1;
    return a.label.localeCompare(b.label, "ru");
  });
}

/** Портрет для фишки, поставленной из боя: по записи бестиария. */
export function artForCreature(creatureId: string | null | undefined): string | null {
  return hasTokenArt(creatureId) ? creatureId! : null;
}

/** Есть ли у фишки хоть какое-то изображение. */
export function hasTokenImage(token: Pick<MapToken, "avatar" | "art">): boolean {
  return tokenImageUrl(token) !== "";
}
