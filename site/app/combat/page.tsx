"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { Plus, Flag, Trash2, RotateCcw } from "lucide-react";
import { CombatView, type CombatWeapon } from "@/components/combat-view";
import { useActiveCharacter } from "@/components/character-provider";
import { activeName, conditionsByName } from "@/lib/token-marks";
import {
  BattleMapPanel,
  placedFromTable,
} from "@/components/battle-map-panel";
import { useTableSnapshot } from "@/components/use-table-battle";
import { loadGuest, sendTableMove } from "@/lib/table-client";
import { PING_LIFE_MS } from "@/components/use-table-broadcast";
import { battleFromTable } from "@/lib/battle";
import { coverAcContribution } from "@/lib/combat-calc";
import type { CombatState } from "@/lib/combat-session";
import { Skeleton } from "@/components/ui/skeleton";
import {
  subscribePlayerCombats,
  getPlayerCombatsSnapshot,
  getPlayerCombatsServerSnapshot,
  savePlayerCombats,
  loadPlayerCombats,
  startCombat,
  updateCombat,
  finishCombat,
  resumeCombat,
  removeCombat,
  setCurrentCombat,
  getCurrentCombat,
  combatsForCharacter,
  activeCombatFor,
  combatSummary,
  type SavedCombat,
} from "@/lib/player-combat-store";

/**
 * Боевой режим.
 *
 * Персонаж и его атаки берутся из того же эндпоинта, что и лист
 * (/api/character) — попадания уже посчитаны computeMeleeAttack /
 * computeRangedAttack, здесь они не пересчитываются.
 *
 * Ход боя хранится в журнале боёв игрока (lib/player-combat-store), поэтому
 * закрытая программа больше не теряет очередь, хиты и журнал: при следующем
 * открытии экран возвращается к тому же бою. Между сохранёнными боями можно
 * переключаться в панели сверху.
 *
 * Противники и порядок инициативы приходят от мастера. Пока серверной
 * части нет, стартовая очередь собирается локально из активного персонажа —
 * дальше её ведёт игрок (режим «только у меня»).
 */

function freshCombat(data: Record<string, unknown>): CombatState {
  const num = (v: unknown, fallback = 0) =>
    typeof v === "number" && Number.isFinite(v) ? v : fallback;
  const hpMax = num(data.hpMax);
  return {
    order: [
      {
        id: typeof data.id === "string" ? data.id : "self",
        name: typeof data.name === "string" ? data.name : "Вы",
        kind: "player",
        initiative: num(data.perception),
        hp: num(data.hpCurrent, hpMax),
        hpMax,
        isSelf: true,
        conditions: [],
      },
    ],
    turnIndex: 0,
    round: 1,
    actionsSpent: 0,
    reactionSpent: false,
    strikeCount: 0,
    targetId: null,
    log: [{ id: "start", text: "Начало боя", at: Date.now() }],
    revision: 0,
  };
}

function weaponsFrom(data: Record<string, unknown>): CombatWeapon[] {
  const attacks = (key: string) => {
    const list = data[key];
    return Array.isArray(list)
      ? (list[0] as CombatWeapon | undefined)
      : undefined;
  };
  const melee = attacks("meleeAttacks");
  const ranged = attacks("rangedAttacks");
  return [
    ranged
      ? {
          name: ranged.name,
          bonus: ranged.bonus,
          damage: ranged.damage,
          traits: ranged.traits,
          ranged: true,
        }
      : null,
    melee
      ? {
          name: melee.name,
          bonus: melee.bonus,
          damage: melee.damage,
          traits: melee.traits,
        }
      : null,
  ].filter(Boolean) as CombatWeapon[];
}

export default function CombatPage() {
  const { activeCharacter } = useActiveCharacter();
  // Стол мастера: карта и ход боя. Не подключён — оба пусты, и экран ведёт бой
  // сам, как и раньше.
  const table = useTableSnapshot();
  /*
   * Метка «сюда» с боевого экрана. На «Столе» она уже есть, но во время боя
   * игрок сидит именно здесь, и уходить на другой экран ради одного тычка —
   * ровно то неудобство, ради которого метку и делали.
   */
  const [pinging, setPinging] = useState(false);
  const [myPings, setMyPings] = useState<
    { x: number; y: number; by?: string; at: string }[]
  >([]);

  const ping = useCallback(
    async (cell: { x: number; y: number }) => {
      const guest = loadGuest();
      if (!guest) return;
      setPinging(false);
      const at = new Date().toISOString();
      setMyPings((prev) => [...prev, { ...cell, by: activeCharacter?.name, at }]);
      await sendTableMove(
        guest.url,
        guest.code,
        "ping",
        cell.x,
        cell.y,
        activeCharacter?.name,
        "ping",
      );
    },
    [activeCharacter?.name],
  );

  // Своя метка гаснет по тому же сроку, что и у мастера.
  useEffect(() => {
    if (!myPings.length) return;
    const timer = setTimeout(() => {
      const cutoff = Date.now() - PING_LIFE_MS;
      setMyPings((prev) => prev.filter((p) => Date.parse(p.at) > cutoff));
    }, 1000);
    return () => clearTimeout(timer);
  }, [myPings]);

  // Результат помечен ключом персонажа: пока не пришёл ответ на текущий ключ,
  // экран считается загружающимся, а устаревший ответ игнорируется. Так
  // обходимся без сброса состояния прямо в теле эффекта.
  const [loaded, setLoaded] = useState<{
    key: string;
    sheet: Record<string, unknown> | null;
  } | null>(null);
  const characterKey = activeCharacter?.id ?? "none";

  /**
   * «Поднять щит» прямо из боя. Пишется в лист — там же, где КД его считает:
   * второго места для этой отметки быть не должно.
   */
  const patchSheetFlag = useCallback(
    (field: "shieldRaised" | "takingCover", value: boolean) => {
      const sheet = loaded?.sheet;
      if (!sheet) return;
      const params = activeCharacter
        ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
        : "";
      const payload: Record<string, unknown> = { ...sheet, [field]: value };
      delete payload._equipmentBonuses;
      setLoaded((prev) =>
        prev ? { ...prev, sheet: { ...prev.sheet, [field]: value } } : prev,
      );
      void fetch(`/api/character${params}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    },
    [activeCharacter, loaded],
  );
  const setShieldRaised = useCallback(
    (raised: boolean) => patchSheetFlag("shieldRaised", raised),
    [patchSheetFlag],
  );
  const setTakingCover = useCallback(
    (cover: boolean) => patchSheetFlag("takingCover", cover),
    [patchSheetFlag],
  );

  const journal = useSyncExternalStore(
    subscribePlayerCombats,
    getPlayerCombatsSnapshot,
    getPlayerCombatsServerSnapshot,
  );

  useEffect(() => {
    const params =
      characterKey === "none"
        ? ""
        : `?characterId=${encodeURIComponent(characterKey)}`;

    fetch(`/api/character${params}`)
      // Отказ сервера — это «персонажа нет», а не битые данные в состоянии:
      // иначе экран падает на первом же обращении к полям.
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        // Персонажа нет — предлагаем создать, а не показываем пустой бой.
        if (!data || !data.id) {
          setLoaded({ key: characterKey, sheet: null });
          return;
        }
        setLoaded({ key: characterKey, sheet: data });

        // Возвращаемся к незавершённому бою; если его нет — заводим новый.
        const stored = loadPlayerCombats();
        const running = activeCombatFor(stored, String(data.id));
        savePlayerCombats(
          running
            ? setCurrentCombat(stored, running.id)
            : startCombat(stored, {
                characterId: String(data.id),
                combat: freshCombat(data),
                title: "Бой",
              }),
        );
      })
      .catch(() => setLoaded({ key: characterKey, sheet: null }));
  }, [characterKey]);

  const fresh = loaded && loaded.key === characterKey ? loaded : null;
  const sheet = fresh?.sheet ?? null;
  const noCharacter = fresh !== null && fresh.sheet === null;
  const characterId = typeof sheet?.id === "string" ? sheet.id : null;
  const current = getCurrentCombat(journal);
  const session =
    current && characterId && current.characterId === characterId
      ? current
      : null;

  const weapons = useMemo(() => (sheet ? weaponsFrom(sheet) : []), [sheet]);

  const mine = useMemo(
    () => (characterId ? combatsForCharacter(journal, characterId) : []),
    [journal, characterId],
  );

  const persist = useCallback(
    (state: CombatState) => {
      if (!session) return;
      savePlayerCombats(updateCombat(loadPlayerCombats(), session.id, state));
    },
    [session],
  );

  const newFight = useCallback(() => {
    if (!sheet || !characterId) return;
    savePlayerCombats(
      startCombat(loadPlayerCombats(), {
        characterId,
        combat: freshCombat(sheet),
        title: `Бой ${mine.length + 1}`,
      }),
    );
  }, [sheet, characterId, mine.length]);

  if (noCharacter) {
    return (
      <div className="combat-surface flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="t-card-title text-[18px]">Нет активного персонажа</p>
        <p className="t-body" style={{ color: "var(--text-muted)" }}>
          Создайте персонажа, чтобы начать бой.
        </p>
        <Link
          href="/characters"
          className="tap-target flex items-center rounded-full bg-accent px-6 t-body font-semibold text-white"
        >
          Создать персонажа
        </Link>
      </div>
    );
  }

  // Все бои завершены — предлагаем начать новый, а не показываем пустоту.
  if (sheet && !session) {
    return (
      <div className="combat-surface flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="t-card-title text-[18px]">Бой завершён</p>
        <p className="t-body" style={{ color: "var(--text-muted)" }}>
          {mine.length > 0
            ? "Прошлые бои сохранены — можно открыть любой заново."
            : "Начните новый бой, когда будете готовы."}
        </p>
        <button
          type="button"
          onClick={newFight}
          className="tap-target flex items-center gap-2 rounded-full bg-accent px-6 t-body font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Новый бой
        </button>
        {mine.length > 0 ? (
          <ul className="mt-2 flex w-full max-w-sm flex-col gap-2">
            {mine.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-label={`Открыть бой: ${c.title}`}
                  onClick={() =>
                    savePlayerCombats(resumeCombat(loadPlayerCombats(), c.id))
                  }
                  className="tap-target flex w-full items-center gap-2 rounded-2xl px-4 t-caption font-semibold"
                  style={{
                    background: "rgba(255,255,255,.1)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  {c.title} · раунд {combatSummary(c).round}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }

  if (!session) {
    return (
      <div className="combat-surface min-h-screen p-[18px]">
        <Skeleton className="h-24 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <CombatView
      key={session.id}
      initialState={session.state}
      weapons={weapons}
      tableName={table.snapshot?.title ?? session.title}
      onStateChange={persist}
      feats={
        Array.isArray(loaded?.sheet?.feats)
          ? (loaded?.sheet?.feats as string[])
          : undefined
      }
      // Подключён стол — карта и очередь приходят от мастера. Не подключён —
      // экран работает как раньше, только на этом устройстве.
      battleMap={
        table.snapshot ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2 px-1 t-caption text-muted-foreground">
              <button
                type="button"
                aria-label="Поставить метку"
                onClick={() => setPinging((v) => !v)}
                className={`tap-mini rounded-full px-3 py-1 t-caption font-semibold ${
                  pinging ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}
              >
                Метка
              </button>
              <span>
                {pinging
                  ? "ткните в клетку — мастер увидит метку"
                  : "Shift с перетаскиванием — линейка"}
              </span>
            </div>
            <BattleMapPanel
              map={table.snapshot.map}
              placedArea={placedFromTable(table.snapshot.area)}
              activeName={activeName(table.snapshot.battle)}
              conditions={conditionsByName(table.snapshot.battle?.order ?? [])}
              ruler
              pings={myPings}
              onPick={pinging ? (cell) => void ping(cell) : undefined}
              empty="Мастер ещё не выложил карту на стол."
            />
          </div>
        ) : undefined
      }
      characterId={activeCharacter?.id ?? null}
      shield={
        (loaded?.sheet?.acShield as number | undefined)
          ? {
              raised: loaded?.sheet?.shieldRaised === true,
              bonus: (loaded?.sheet?.acShield as number) ?? 0,
              onToggle: setShieldRaised,
            }
          : null
      }
      cover={
        loaded?.sheet
          ? {
              active: loaded.sheet.takingCover === true,
              bonus: coverAcContribution(
                loaded.sheet as unknown as Parameters<
                  typeof coverAcContribution
                >[0],
              ),
              onToggle: setTakingCover,
            }
          : null
      }
      spellDc={
        typeof loaded?.sheet?.spellDc === "number" ? loaded.sheet.spellDc : null
      }
      tableBattle={
        table.snapshot?.battle
          ? battleFromTable(table.snapshot.battle, activeCharacter?.name)
          : null
      }
      sessionPanel={
        <SessionPanel
          combats={mine}
          currentId={session.id}
          onOpen={(id) =>
            savePlayerCombats(resumeCombat(loadPlayerCombats(), id))
          }
          onNew={newFight}
          onFinish={(id) =>
            savePlayerCombats(finishCombat(loadPlayerCombats(), id))
          }
          onRemove={(id) =>
            savePlayerCombats(removeCombat(loadPlayerCombats(), id))
          }
        />
      }
      // transport={createWebSocketTransport("wss://…/session/<id>")}
    />
  );
}

function SessionPanel({
  combats,
  currentId,
  onOpen,
  onNew,
  onFinish,
  onRemove,
}: {
  combats: SavedCombat[];
  currentId: string;
  onOpen: (id: string) => void;
  onNew: () => void;
  onFinish: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="mb-3.5">
      <div className="t-rubric mb-2.5" style={{ color: "var(--text-muted)" }}>
        Сохранённые бои
      </div>
      <ul className="mb-2.5 flex flex-col gap-2" data-testid="combat-sessions">
        {combats.map((c) => {
          const summary = combatSummary(c);
          const open = c.id === currentId;
          return (
            <li key={c.id} className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Открыть бой: ${c.title}`}
                onClick={() => onOpen(c.id)}
                className="min-w-0 flex-1 rounded-2xl px-3 py-2 text-left"
                style={{
                  background: open
                    ? "color-mix(in srgb, var(--color-primary) 22%, transparent)"
                    : "rgba(255,255,255,.08)",
                }}
              >
                <span className="block truncate t-body font-semibold">
                  {c.title}
                  {c.status === "finished" ? " · завершён" : ""}
                </span>
                <span className="t-caption" style={{ color: "var(--text-muted)" }}>
                  Раунд {summary.round} · хиты {summary.hp}/{summary.hpMax}
                </span>
              </button>
              {c.status === "active" ? (
                <button
                  type="button"
                  aria-label={`Завершить бой: ${c.title}`}
                  onClick={() => onFinish(c.id)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{ background: "rgba(255,255,255,.12)" }}
                >
                  <Flag
                    className="h-[17px] w-[17px]"
                    style={{ color: "var(--text-secondary)" }}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Удалить бой: ${c.title}`}
                  onClick={() => onRemove(c.id)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{ background: "rgba(255,255,255,.12)" }}
                >
                  <Trash2
                    className="h-[17px] w-[17px]"
                    style={{ color: "var(--color-accent-soft)" }}
                  />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={onNew}
        className="tap-target flex w-full items-center justify-center gap-2 rounded-full t-caption font-semibold"
        style={{ background: "rgba(255,255,255,.1)", color: "var(--text-secondary)" }}
      >
        <Plus className="h-4 w-4" />
        Новый бой
      </button>
    </div>
  );
}
