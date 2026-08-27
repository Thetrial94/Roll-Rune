/**
 * Кампании мастера: несколько игровых групп параллельно.
 *
 * Хранится локально, как трекер инициативы и состояние магии — режим мастера
 * работает только в настольной версии и пока живёт без сервера. Логика вынесена
 * в чистые функции, чтобы её можно было покрыть тестами и позже переложить на
 * серверное хранилище без переписывания экранов.
 */

import type { Difficulty, EncounterEntry } from "./encounter";
import { touch } from "@/lib/sync-client";

/** Заготовленное столкновение внутри кампании. */
export interface SavedEncounter {
  id: string;
  name: string;
  entries: EncounterEntry[];
  partyLevel: number;
  partySize: number;
  difficulty: Difficulty;
  totalXp: number;
  createdAt: string;
}

/** Вид записи: от него зависит фильтр и подпись в списке. */
export type NoteKind = "npc" | "location" | "plot" | "plan" | "session";

export const NOTE_KIND_LABEL: Record<NoteKind, string> = {
  npc: "NPC",
  location: "Локация",
  plot: "Сюжет",
  plan: "План",
  session: "Сессия",
};

export const NOTE_KINDS: NoteKind[] = [
  "npc",
  "location",
  "plot",
  "plan",
  "session",
];

export interface CampaignNote {
  id: string;
  title: string;
  body: string;
  kind: NoteKind;
  /** Закреплённые записи держатся вверху списка. */
  pinned: boolean;
  /** Дата игры — заполняется у записей вида «Сессия». */
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignMember {
  id: string;
  /** Имя игрока за столом. */
  playerName: string;
  characterName: string;
  ancestry: string;
  characterClass: string;
  level: number;
  /** Модификатор Восприятия — для скрытых бросков мастера. */
  perception: number;
  /** Модификатор Скрытности — для скрытых бросков мастера. */
  stealth: number;
  notes: string;
}

/**
 * Как растёт партия: по накопленному опыту или по вехам, когда мастер сам
 * решает, в какой момент дать уровень.
 */
export type Progression = "xp" | "milestone";

export const PROGRESSION_LABEL: Record<Progression, string> = {
  xp: "Опыт",
  milestone: "Вехи",
};

export interface Campaign {
  id: string;
  name: string;
  summary: string;
  progression: Progression;
  /** Уровень партии — от него считается бюджет опыта столкновений. */
  partyLevel: number;
  /** Накопленный опыт до следующего уровня (0..999). */
  xp: number;
  members: CampaignMember[];
  /** Бои, собранные заранее: за столом запускаются в трекер одной кнопкой. */
  encounters: SavedEncounter[];
  /** Записи по кампании: NPC, локации, сюжет, планы и журнал сессий. */
  notes: CampaignNote[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GmState {
  campaigns: Campaign[];
  activeCampaignId: string | null;
}

export const GM_KEY = "rnr-gm";

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 20;

/** В PF2e персонаж поднимает уровень каждую тысячу опыта. */
export const XP_PER_LEVEL = 1000;

export function emptyGmState(): GmState {
  return { campaigns: [], activeCampaignId: null };
}

function nowIso(): string {
  return new Date().toISOString();
}

/** Идентификатор для новой кампании или участника. */
export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Math.floor(Math.random() * 1e12).toString(36)}`;
}

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return MIN_LEVEL;
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, Math.round(level)));
}

/* ------------------------------------------------------------------ */
/* Кампании                                                            */
/* ------------------------------------------------------------------ */

export function createCampaign(
  state: GmState,
  name: string,
  options: { id?: string; now?: string } = {}
): GmState {
  const trimmed = name.trim();
  if (!trimmed) return state;

  const stamp = options.now ?? nowIso();
  const campaign: Campaign = {
    id: options.id ?? newId(),
    name: trimmed,
    summary: "",
    progression: "xp",
    partyLevel: MIN_LEVEL,
    xp: 0,
    members: [],
    encounters: [],
    notes: [],
    archived: false,
    createdAt: stamp,
    updatedAt: stamp,
  };

  return {
    campaigns: [...state.campaigns, campaign],
    // Первая созданная кампания сразу становится активной.
    activeCampaignId: state.activeCampaignId ?? campaign.id,
  };
}

type CampaignPatch = Partial<
  Pick<
    Campaign,
    "name" | "summary" | "partyLevel" | "archived" | "xp" | "progression"
  >
>;

export function updateCampaign(
  state: GmState,
  id: string,
  patch: CampaignPatch,
  now?: string
): GmState {
  return {
    ...state,
    campaigns: state.campaigns.map((c) => {
      if (c.id !== id) return c;
      const next: Campaign = { ...c, ...patch, updatedAt: now ?? nowIso() };
      if (patch.name !== undefined) {
        const trimmed = patch.name.trim();
        next.name = trimmed || c.name;
      }
      if (patch.partyLevel !== undefined) {
        next.partyLevel = clampLevel(patch.partyLevel);
      }
      return next;
    }),
  };
}

export function deleteCampaign(state: GmState, id: string): GmState {
  const campaigns = state.campaigns.filter((c) => c.id !== id);
  const activeGone = state.activeCampaignId === id;
  const fallback = campaigns.find((c) => !c.archived) ?? campaigns[0] ?? null;
  return {
    campaigns,
    activeCampaignId: activeGone
      ? (fallback?.id ?? null)
      : state.activeCampaignId,
  };
}

export function setActiveCampaign(state: GmState, id: string | null): GmState {
  if (id !== null && !state.campaigns.some((c) => c.id === id)) return state;
  return { ...state, activeCampaignId: id };
}

export function getActiveCampaign(state: GmState): Campaign | null {
  if (!state.activeCampaignId) return null;
  return state.campaigns.find((c) => c.id === state.activeCampaignId) ?? null;
}

/** Активные кампании впереди, архив — в конце; внутри по дате изменения. */
export function sortedCampaigns(state: GmState): Campaign[] {
  return [...state.campaigns].sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

/* ------------------------------------------------------------------ */
/* Состав группы                                                       */
/* ------------------------------------------------------------------ */

export function addMember(
  state: GmState,
  campaignId: string,
  member: Partial<CampaignMember> = {},
  options: { id?: string; now?: string } = {}
): GmState {
  const entry: CampaignMember = {
    id: options.id ?? newId(),
    playerName: member.playerName?.trim() ?? "",
    characterName: member.characterName?.trim() ?? "",
    ancestry: member.ancestry ?? "",
    characterClass: member.characterClass ?? "",
    level: clampLevel(member.level ?? MIN_LEVEL),
    perception: Math.round(member.perception ?? 0) || 0,
    stealth: Math.round(member.stealth ?? 0) || 0,
    notes: member.notes ?? "",
  };

  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            members: [...c.members, entry],
            updatedAt: options.now ?? nowIso(),
          }
        : c
    ),
  };
}

export function updateMember(
  state: GmState,
  campaignId: string,
  memberId: string,
  patch: Partial<Omit<CampaignMember, "id">>,
  now?: string
): GmState {
  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            updatedAt: now ?? nowIso(),
            members: c.members.map((m) =>
              m.id === memberId
                ? {
                    ...m,
                    ...patch,
                    level:
                      patch.level !== undefined
                        ? clampLevel(patch.level)
                        : m.level,
                  }
                : m
            ),
          }
        : c
    ),
  };
}

export function removeMember(
  state: GmState,
  campaignId: string,
  memberId: string,
  now?: string
): GmState {
  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            members: c.members.filter((m) => m.id !== memberId),
            updatedAt: now ?? nowIso(),
          }
        : c
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Опыт и рост партии                                                  */
/* ------------------------------------------------------------------ */

export interface XpPreview {
  /** Опыт после начисления, уже за вычетом потраченного на уровни. */
  xp: number;
  /** Сколько уровней поднимет партия. */
  levelsGained: number;
  /** Итоговый уровень партии. */
  partyLevel: number;
}

/**
 * Считает, что произойдёт при начислении опыта, ничего не меняя.
 * На 20 уровне рост останавливается, а лишний опыт не копится.
 */
export function previewXp(campaign: Campaign, amount: number): XpPreview {
  const gain = Math.max(0, Math.round(amount));
  let xp = campaign.xp + gain;
  let partyLevel = campaign.partyLevel;
  let levelsGained = 0;

  while (xp >= XP_PER_LEVEL && partyLevel < MAX_LEVEL) {
    xp -= XP_PER_LEVEL;
    partyLevel += 1;
    levelsGained += 1;
  }

  if (partyLevel >= MAX_LEVEL) xp = Math.min(xp, XP_PER_LEVEL - 1);

  return { xp, levelsGained, partyLevel };
}

/**
 * Начисляет опыт партии. Набранные уровни поднимают и уровень партии, и
 * уровень каждого участника — за столом группа растёт вместе.
 */
export function awardXp(
  state: GmState,
  campaignId: string,
  amount: number,
  now?: string
): GmState {
  const campaign = state.campaigns.find((c) => c.id === campaignId);
  if (!campaign) return state;
  // В режиме вех опыт не считается вовсе — уровень даёт мастер.
  if (campaign.progression === "milestone") return state;

  const result = previewXp(campaign, amount);
  const stamp = now ?? nowIso();

  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            xp: result.xp,
            partyLevel: result.partyLevel,
            members:
              result.levelsGained > 0
                ? c.members.map((m) => ({
                    ...m,
                    level: clampLevel(m.level + result.levelsGained),
                  }))
                : c.members,
            updatedAt: stamp,
          }
        : c
    ),
  };
}

/**
 * Ручное изменение уровня партии: вместе с ней двигаются уровни участников.
 * Используется в режиме вех, но работает в любом — мастеру может понадобиться
 * поправить уровень руками.
 */
export function shiftPartyLevel(
  state: GmState,
  campaignId: string,
  delta: number,
  now?: string
): GmState {
  const campaign = state.campaigns.find((c) => c.id === campaignId);
  if (!campaign || delta === 0) return state;

  const partyLevel = clampLevel(campaign.partyLevel + delta);
  const applied = partyLevel - campaign.partyLevel;
  if (applied === 0) return state;

  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            partyLevel,
            // Опыт до следующего уровня начинается заново.
            xp: 0,
            members: c.members.map((m) => ({
              ...m,
              level: clampLevel(m.level + applied),
            })),
            updatedAt: now ?? nowIso(),
          }
        : c
    ),
  };
}

/** Сколько опыта осталось до следующего уровня. */
export function xpToNextLevel(campaign: Campaign): number {
  if (campaign.partyLevel >= MAX_LEVEL) return 0;
  return Math.max(0, XP_PER_LEVEL - campaign.xp);
}

/* ------------------------------------------------------------------ */
/* Записи по кампании                                                  */
/* ------------------------------------------------------------------ */

export function addNote(
  state: GmState,
  campaignId: string,
  note: Partial<Omit<CampaignNote, "id" | "createdAt" | "updatedAt">> = {},
  options: { id?: string; now?: string } = {}
): GmState {
  const stamp = options.now ?? nowIso();
  const entry: CampaignNote = {
    id: options.id ?? newId(),
    title: note.title?.trim() ?? "",
    body: note.body ?? "",
    kind: note.kind ?? "plot",
    pinned: note.pinned ?? false,
    date: note.date ?? "",
    createdAt: stamp,
    updatedAt: stamp,
  };

  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? { ...c, notes: [entry, ...c.notes], updatedAt: stamp }
        : c
    ),
  };
}

export function updateNote(
  state: GmState,
  campaignId: string,
  noteId: string,
  patch: Partial<Omit<CampaignNote, "id" | "createdAt">>,
  now?: string
): GmState {
  const stamp = now ?? nowIso();
  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            updatedAt: stamp,
            notes: c.notes.map((n) =>
              n.id === noteId ? { ...n, ...patch, updatedAt: stamp } : n
            ),
          }
        : c
    ),
  };
}

export function deleteNote(
  state: GmState,
  campaignId: string,
  noteId: string,
  now?: string
): GmState {
  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            notes: c.notes.filter((n) => n.id !== noteId),
            updatedAt: now ?? nowIso(),
          }
        : c
    ),
  };
}

export function toggleNotePin(
  state: GmState,
  campaignId: string,
  noteId: string,
  now?: string
): GmState {
  const campaign = state.campaigns.find((c) => c.id === campaignId);
  const note = campaign?.notes.find((n) => n.id === noteId);
  if (!note) return state;
  return updateNote(state, campaignId, noteId, { pinned: !note.pinned }, now);
}

/** Закреплённые сверху, дальше — по времени изменения. */
export function sortedNotes(campaign: Campaign): CampaignNote[] {
  return [...campaign.notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

/** Фильтр по виду записи и подстроке в заголовке или тексте. */
export function filterNotes(
  notes: CampaignNote[],
  options: { kind?: NoteKind | null; query?: string } = {}
): CampaignNote[] {
  const query = options.query?.trim().toLowerCase() ?? "";
  return notes.filter((n) => {
    if (options.kind && n.kind !== options.kind) return false;
    if (!query) return true;
    return (
      n.title.toLowerCase().includes(query) ||
      n.body.toLowerCase().includes(query)
    );
  });
}

/**
 * Дописывает строку в журнал сессии за нужный день. Если записи за этот день
 * ещё нет, она создаётся. Используется прямо во время боя: мастер записывает
 * происходящее, не выходя из трекера.
 */
export function appendSessionLog(
  state: GmState,
  campaignId: string,
  line: string,
  options: { date?: string; now?: string; id?: string; round?: number } = {}
): GmState {
  const text = line.trim();
  if (!text) return state;

  const stamp = options.now ?? nowIso();
  const date = options.date ?? stamp.slice(0, 10);
  const entry =
    options.round != null ? `Раунд ${options.round}: ${text}` : text;

  const campaign = state.campaigns.find((c) => c.id === campaignId);
  if (!campaign) return state;

  const existing = campaign.notes.find(
    (n) => n.kind === "session" && n.date === date
  );

  if (existing) {
    const body = existing.body ? `${existing.body}\n${entry}` : entry;
    return updateNote(state, campaignId, existing.id, { body }, stamp);
  }

  return addNote(
    state,
    campaignId,
    {
      kind: "session",
      date,
      title: `Сессия от ${date}`,
      body: entry,
    },
    { id: options.id, now: stamp }
  );
}

/** Запись журнала за указанный день, если она есть. */
export function sessionLogFor(
  campaign: Campaign,
  date: string
): CampaignNote | null {
  return (
    campaign.notes.find((n) => n.kind === "session" && n.date === date) ?? null
  );
}

/* ------------------------------------------------------------------ */
/* Заготовленные бои                                                   */
/* ------------------------------------------------------------------ */

export function saveEncounter(
  state: GmState,
  campaignId: string,
  encounter: Omit<SavedEncounter, "id" | "createdAt">,
  options: { id?: string; now?: string } = {}
): GmState {
  const stamp = options.now ?? nowIso();
  const entry: SavedEncounter = {
    ...encounter,
    name: encounter.name.trim() || "Без названия",
    id: options.id ?? newId(),
    createdAt: stamp,
  };

  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            // Свежие заготовки сверху.
            encounters: [entry, ...c.encounters],
            updatedAt: stamp,
          }
        : c
    ),
  };
}

export function renameEncounter(
  state: GmState,
  campaignId: string,
  encounterId: string,
  name: string,
  now?: string
): GmState {
  const trimmed = name.trim();
  if (!trimmed) return state;
  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            updatedAt: now ?? nowIso(),
            encounters: c.encounters.map((e) =>
              e.id === encounterId ? { ...e, name: trimmed } : e
            ),
          }
        : c
    ),
  };
}

export function deleteEncounter(
  state: GmState,
  campaignId: string,
  encounterId: string,
  now?: string
): GmState {
  return {
    ...state,
    campaigns: state.campaigns.map((c) =>
      c.id === campaignId
        ? {
            ...c,
            encounters: c.encounters.filter((e) => e.id !== encounterId),
            updatedAt: now ?? nowIso(),
          }
        : c
    ),
  };
}

/**
 * Состав кампании в виде участников для трекера инициативы. Имя берём по
 * персонажу, а если он не указан — по игроку, чтобы строка не была пустой.
 */
export function campaignPartyMembers(
  campaign: Campaign
): { name: string }[] {
  return campaign.members
    .map((m, index) => ({
      name:
        m.characterName.trim() ||
        m.playerName.trim() ||
        `Игрок ${index + 1}`,
    }));
}

/** Средний уровень состава — подсказка для поля «уровень партии». */
export function suggestedPartyLevel(campaign: Campaign): number | null {
  if (campaign.members.length === 0) return null;
  const sum = campaign.members.reduce((acc, m) => acc + m.level, 0);
  return clampLevel(sum / campaign.members.length);
}

export function partySize(campaign: Campaign): number {
  return campaign.members.length;
}

/* ------------------------------------------------------------------ */
/* Сохранение                                                          */
/* ------------------------------------------------------------------ */

/** Приводит прочитанное к ожидаемой форме: хранилище переживает обновления. */
export function normalizeGmState(raw: unknown): GmState {
  const base = emptyGmState();
  if (!raw || typeof raw !== "object") return base;

  const input = raw as Partial<GmState>;
  if (!Array.isArray(input.campaigns)) return base;

  const campaigns: Campaign[] = input.campaigns
    .filter((c): c is Campaign => !!c && typeof c === "object" && !!c.id)
    .map((c) => ({
      id: String(c.id),
      name: typeof c.name === "string" ? c.name : "Без названия",
      summary: typeof c.summary === "string" ? c.summary : "",
      progression: c.progression === "milestone" ? "milestone" : "xp",
      partyLevel: clampLevel(Number(c.partyLevel ?? MIN_LEVEL)),
      xp: Math.min(
        XP_PER_LEVEL - 1,
        Math.max(0, Math.round(Number(c.xp ?? 0)) || 0)
      ),
      archived: Boolean(c.archived),
      createdAt: typeof c.createdAt === "string" ? c.createdAt : nowIso(),
      updatedAt: typeof c.updatedAt === "string" ? c.updatedAt : nowIso(),
      notes: Array.isArray(c.notes)
        ? c.notes
            .filter((n): n is CampaignNote => !!n && typeof n === "object")
            .map((n) => ({
              id: String(n.id ?? newId()),
              title: typeof n.title === "string" ? n.title : "",
              body: typeof n.body === "string" ? n.body : "",
              kind: NOTE_KINDS.includes(n.kind as NoteKind)
                ? (n.kind as NoteKind)
                : "plot",
              pinned: Boolean(n.pinned),
              date: typeof n.date === "string" ? n.date : "",
              createdAt: typeof n.createdAt === "string" ? n.createdAt : nowIso(),
              updatedAt: typeof n.updatedAt === "string" ? n.updatedAt : nowIso(),
            }))
        : [],
      encounters: Array.isArray(c.encounters)
        ? c.encounters
            .filter(
              (e): e is SavedEncounter =>
                !!e && typeof e === "object" && Array.isArray(e.entries)
            )
            .map((e) => ({
              id: String(e.id ?? newId()),
              name: typeof e.name === "string" ? e.name : "Без названия",
              entries: e.entries,
              partyLevel: clampLevel(Number(e.partyLevel ?? MIN_LEVEL)),
              partySize: Math.max(1, Number(e.partySize ?? 4) || 4),
              difficulty: e.difficulty ?? "moderate",
              totalXp: Number(e.totalXp ?? 0) || 0,
              createdAt: typeof e.createdAt === "string" ? e.createdAt : nowIso(),
            }))
        : [],
      members: Array.isArray(c.members)
        ? c.members
            .filter((m): m is CampaignMember => !!m && typeof m === "object")
            .map((m) => ({
              id: String(m.id ?? newId()),
              playerName: typeof m.playerName === "string" ? m.playerName : "",
              characterName:
                typeof m.characterName === "string" ? m.characterName : "",
              ancestry: typeof m.ancestry === "string" ? m.ancestry : "",
              characterClass:
                typeof m.characterClass === "string" ? m.characterClass : "",
              level: clampLevel(Number(m.level ?? MIN_LEVEL)),
              perception: Math.round(Number(m.perception ?? 0)) || 0,
              stealth: Math.round(Number(m.stealth ?? 0)) || 0,
              notes: typeof m.notes === "string" ? m.notes : "",
            }))
        : [],
    }));

  const activeId =
    typeof input.activeCampaignId === "string" &&
    campaigns.some((c) => c.id === input.activeCampaignId)
      ? input.activeCampaignId
      : (campaigns.find((c) => !c.archived)?.id ?? null);

  return { campaigns, activeCampaignId: activeId };
}

export function saveGmState(state: GmState): void {
  // Отметка для синхронизации: состояние менялось на этом устройстве.
  touch("rnr-gm");
  try {
    window.localStorage.setItem(GM_KEY, JSON.stringify(state));
  } catch {
    //
  }
}

export function loadGmState(): GmState {
  try {
    const raw = window.localStorage.getItem(GM_KEY);
    return raw ? normalizeGmState(JSON.parse(raw)) : emptyGmState();
  } catch {
    return emptyGmState();
  }
}
