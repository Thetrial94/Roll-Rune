import { allClassChoices, type ClassChoiceOption } from "@/lib/class-choices";

/**
 * «Перенастройка» (Reconfigure) — классовая особенность изобретателя с
 * третьего уровня.
 *
 * Книга: «Потратив 1 день свободного времени и сделав проверку Ремесла по
 * высокому КС вашего уровня, вы при успехе заменяете одну модификацию инновации
 * на другую того же ранга». До сих пор особенность была описана словами и
 * только: выбранная на повышении модификация оставалась с персонажем навсегда,
 * потому что менять её было негде.
 *
 * Ранг не смешивается: начальную меняют на начальную, прорывную на прорывную.
 * Это и есть всё правило, поэтому замена ограничена своим же ключом выбора.
 */

/** Ключи выборов, которые «Перенастройка» разрешает менять. */
export const RECONFIGURABLE_KEYS = [
  "inventor-modification",
  "inventor-modification-breakthrough",
  "inventor-modification-revolutionary",
] as const;

/** Уровень, с которого изобретатель получает «Перенастройку». */
export const RECONFIGURE_LEVEL = 3;

export function canReconfigure(
  characterClass: string | undefined | null,
  level: number,
): boolean {
  return (
    (characterClass ?? "").toLowerCase() === "изобретатель" &&
    level >= RECONFIGURE_LEVEL
  );
}

export interface ReconfigurableSlot {
  /** Ключ выбора: он же ранг модификации. */
  key: string;
  title: string;
  current: ClassChoiceOption;
  /** Чем можно заменить — того же ранга и подходящее этой инновации. */
  alternatives: ClassChoiceOption[];
}

/**
 * Что персонаж может перенастроить прямо сейчас.
 *
 * Варианты фильтруются тем же условием `requires`, что и в мастере повышения:
 * модификации брони не предлагаются тому, кто построил оружие, а привязанные к
 * форме брони — тому, у кого другая форма. Иначе перенастройка стала бы дырой,
 * через которую берут чужие модификации.
 */
export function reconfigurableSlots(
  choices: Record<string, string> | undefined | null,
): ReconfigurableSlot[] {
  const made = choices ?? {};
  const all = allClassChoices();
  const slots: ReconfigurableSlot[] = [];

  for (const key of RECONFIGURABLE_KEYS) {
    const chosenId = made[key];
    if (!chosenId) continue;
    const choice = all.find((c) => c.key === key);
    if (!choice) continue;
    const current = choice.options.find((o) => o.id === chosenId);
    if (!current) continue;

    // Условий у варианта может быть несколько, и тогда хватает любого — так
    // же, как их читает мастер повышения.
    const allowed = (option: ClassChoiceOption) => {
      const req = option.requires;
      if (!req) return true;
      const list = Array.isArray(req) ? req : [req];
      if (list.length === 0) return true;
      return list.some((r) => {
        const picked = made[r.key];
        return !!picked && r.options.includes(picked);
      });
    };

    slots.push({
      key,
      title: choice.title,
      current,
      alternatives: choice.options.filter(
        (o) => o.id !== chosenId && allowed(o),
      ),
    });
  }
  return slots;
}

/** Замена одной модификации на другую того же ранга. */
export function reconfigure(
  choices: Record<string, string> | undefined | null,
  key: string,
  optionId: string,
): Record<string, string> {
  const made = { ...(choices ?? {}) };
  const slot = reconfigurableSlots(made).find((s) => s.key === key);
  // Меняем только то, что действительно можно поменять, и только на вариант
  // из своего же ранга: иначе через это окно можно было бы поставить что
  // угодно куда угодно.
  if (!slot) return made;
  if (!slot.alternatives.some((o) => o.id === optionId)) return made;
  made[key] = optionId;
  return made;
}
