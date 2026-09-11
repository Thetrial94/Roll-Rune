"use client";

import { useCallback, useEffect, useMemo, useReducer, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Dices,
  ArrowDownUp,
  Plus,
  Minus,
  Copy,
  Trash2,
  Skull,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  UserPlus,
  Layers,
  Swords,
} from "lucide-react";
import {
  trackerReducer,
  initiativeTargets,
  groupCombatants,
  combatantFromCreature,
  type TrackerState,
  type Combatant,
  type CombatantGroup,
} from "@/lib/tracker";
import {
  finishBattle,
  getBattlesServerSnapshot,
  getBattlesSnapshot,
  subscribeBattles,
  getCurrentBattle,
  loadBattles,
  saveBattles,
  setCurrentBattle,
  sortedBattles,
  updateBattleState,
  type BattlesState,
  type SavedBattle,
} from "@/lib/battles-store";
import { rollD20 } from "@/lib/hidden-rolls";
import {
  addToken,
  freeSpot,
  tokenSizeForTraits,
  getMapsServerSnapshot,
  getMapsSnapshot,
  loadMaps,
  moveToken,
  replaceTokens,
  saveMaps,
  subscribeMaps,
} from "@/lib/map-store";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";
import { artForCreature } from "@/lib/token-art";
import { battleFromTracker } from "@/lib/battle";
import { findCondition } from "@/lib/character-conditions";
import { pullTokensFromTracker } from "@/lib/map-tracker-sync";
import { BattleStage } from "@/components/battle-stage";
import { BattleMapPanel } from "@/components/battle-map-panel";
import { AreaPicker } from "@/components/area-picker";
import type { PlacedArea } from "@/components/table-board";
import type { SpellArea } from "@/lib/spell-area";
import {
  getAreaServerSnapshot,
  getAreaSnapshot,
  saveArea,
  subscribeArea,
} from "@/lib/battle-area-store";
import { CreatureStatblock } from "@/components/creature-statblock";
import { statblockFor, adjustmentOf } from "@/lib/creature-statblock";
import { BattleSwitcher } from "@/components/battle-switcher";
import { useTableBroadcast } from "@/components/use-table-broadcast";
import { applyPlayerMove } from "@/lib/table-move-apply";
import { activeName, conditionsByName } from "@/lib/token-marks";
import { playerBattle } from "@/lib/table-share";
import type { TableMove } from "@/lib/table-moves";
import { BattleLog } from "@/components/battle-log";
import { ConditionsCheatSheet } from "@/components/gm-reference";
import { toast } from "sonner";
import { useGm } from "@/components/gm-provider";
import { appendSessionLog, awardXp, previewXp } from "@/lib/gm-store";

/**
 * Быстрые состояния мастера берутся из общего словаря, а не из своих строк.
 *
 * Раньше здесь лежали пять строк, и две из них не совпадали со словарём
 * игрока: «Ошеломлён» в словаре отсутствовал вовсе, а «Раненый» не равен
 * «Ранен». Мастер вешал состояние — у игрока в числах не менялось ничего.
 * Теперь берутся ключи, и поправки к атакам, КД и навыкам считаются у игрока
 * сами.
 */
const QUICK_CONDITION_KEYS = [
  "frightened",
  "slowed",
  "stunned",
  "offGuard",
  "grabbed",
  "sickened",
  "clumsy",
  "enfeebled",
] as const;

const QUICK_CONDITIONS = QUICK_CONDITION_KEYS.map((key) => {
  const def = findCondition(key);
  return { key, name: def?.name ?? key, valued: def?.valued ?? false };
});

function removeBattleFromJournal(state: BattlesState, id: string): BattlesState {
  return {
    battles: state.battles.filter((b) => b.id !== id),
    currentId: state.currentId === id ? null : state.currentId,
  };
}

function emptyState(): TrackerState {
  return {
    id: "empty",
    title: "Бой",
    round: 1,
    turnIndex: 0,
    order: [],
    createdAt: "",
  };
}

export default function TrackerRunPage() {
  // Старт всегда с пустого состояния (совпадает с пререндером статик-экспорта),
  // а сохранённый бой подгружаем в эффекте после монтирования — иначе гидратация
  // рассинхронизируется (localStorage недоступен при пререндере).
  const [state, dispatch] = useReducer(trackerReducer, undefined, emptyState);
  const [hydrated, setHydrated] = useState(false);
  // Одинаковых существ подряд показываем одной строкой — иначе пять гоблинов
  // занимают пол-экрана.
  const [grouped, setGrouped] = useState(true);
  const gm = useGm();
  // Журнал боёв — внешнее хранилище: подписка даёт и перерисовку при записи,
  // и синхронизацию со вторым окном программы.
  const journal = useSyncExternalStore(
    subscribeBattles,
    getBattlesSnapshot,
    getBattlesServerSnapshot
  );
  // Что выбрано в очереди слева. Очередь отвечает на вопрос «когда», карточки
  // под картой — «что я могу сделать»; выбор связывает их, чтобы одно и то же
  // имя в двух местах перестало быть повтором и стало навигацией.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Область заклинания: выбранная фигура и уже поставленная на поле.
  const [area, setArea] = useState<SpellArea | null>(null);
  // Поставленная область живёт в общем месте: ставят её здесь, а на стол
  // игрокам она уезжает с экрана карт.
  const storedArea = useSyncExternalStore(
    subscribeArea,
    getAreaSnapshot,
    getAreaServerSnapshot,
  );
  const placedArea: PlacedArea | null = storedArea
    ? {
        area: { shape: storedArea.shape, feet: storedArea.feet },
        origin: storedArea.origin,
        towards: storedArea.towards,
      }
    : null;
  const setPlacedArea = (placed: PlacedArea | null) =>
    saveArea(
      placed
        ? {
            shape: placed.area.shape,
            feet: placed.area.feet,
            origin: placed.origin,
            towards: placed.towards,
          }
        : null,
    );
  const pickCombatant = (id: string) => {
    setSelectedId((prev) => (prev === id ? null : id));
    // Карточка может быть ниже сгиба — подводим её к глазам.
    requestAnimationFrame(() => {
      document
        .querySelector(`[data-combatant="${id}"]`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  };
  const mapsState = useSyncExternalStore(
    subscribeMaps,
    getMapsSnapshot,
    getMapsServerSnapshot
  );

  // Разовая загрузка: переносит бой из старого одиночного хранилища и
  // открывает тот, что был открыт в прошлый раз.
  useEffect(() => {
    const loaded = loadBattles();
    const current = getCurrentBattle(loaded);
    if (current) dispatch({ type: "hydrate", state: current.state });
    // Разовый флаг «загрузка завершена»: без него экран мигал бы сообщением
    // «нет открытого боя» до того, как журнал прочитан с диска.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrated(true);
  }, []);

  // Ход боя пишется на диск при каждом изменении: бой переживает перезапуск
  // программы и остаётся в журнале.
  useEffect(() => {
    if (!hydrated || state.id === "empty") return;
    const snapshot = getBattlesSnapshot();
    if (!snapshot.currentId) return;
    saveBattles(updateBattleState(snapshot, snapshot.currentId, state));
  }, [state, hydrated]);

  const battles = sortedBattles(journal);

  function openBattle(battle: SavedBattle) {
    saveBattles(setCurrentBattle(getBattlesSnapshot(), battle.id));
    dispatch({ type: "hydrate", state: battle.state });
  }

  function closeBattle() {
    const snapshot = getBattlesSnapshot();
    const currentId = snapshot.currentId;
    if (!currentId) return;

    const battle = snapshot.battles.find((b) => b.id === currentId);
    const campaignId = battle?.campaignId ?? null;
    const award = battle?.xpAward ?? 0;
    const campaign = campaignId
      ? (gm.state.campaigns.find((c) => c.id === campaignId) ?? null)
      : null;

    // Строка о бое уходит в журнал сессии; опыт — только если кампания
    // растёт по опыту, в режиме вех уровень даёт мастер сам.
    if (campaign && campaignId) {
      const byXp = campaign.progression === "xp" && award > 0;
      const preview = byXp ? previewXp(campaign, award) : null;
      const round = state.round;
      const title = battle?.title ?? "без названия";
      const line = byXp
        ? `Бой «${title}» завершён · +${award} опыта`
        : `Бой «${title}» завершён`;

      gm.update((prev) =>
        appendSessionLog(
          byXp ? awardXp(prev, campaignId, award) : prev,
          campaignId,
          line,
          { round }
        )
      );

      if (preview) {
        toast.success(
          preview.levelsGained > 0
            ? `Начислено ${award} опыта · партия выросла до ${preview.partyLevel} уровня`
            : `Начислено ${award} опыта партии`
        );
      } else {
        toast.success("Бой завершён и записан в журнал");
      }
    }

    saveBattles(finishBattle(snapshot, currentId));
    dispatch({ type: "hydrate", state: emptyState() });
  }

  function dropBattle(id: string) {
    saveBattles(removeBattleFromJournal(getBattlesSnapshot(), id));
  }

  const currentMap =
    mapsState.maps.find((m) => m.id === mapsState.currentId) ??
    mapsState.maps[0] ??
    null;

  /**
   * Противник, добавленный посреди боя, встаёт и на карту — если она открыта.
   *
   * Связь по `combatantId` та же, что и у поставленных заранее: урон ходит в
   * обе стороны, и карта с трекером не расходятся. Карты нет — участник просто
   * появляется в очереди, и это не ошибка: бой ведут и без поля.
   */
  const placeOnMap = useCallback(
    (combatant: Combatant) => {
      if (!currentMap) return;
      const maps = loadMaps();
      const map = maps.maps.find((m) => m.id === currentMap.id);
      if (!map) return;
      saveMaps(
        addToken(maps, map.id, {
          name: combatant.name,
          kind: "foe",
          art: artForCreature(combatant.creatureId),
          // Место на поле — по размеру существа, а не всем по клетке.
          size: tokenSizeForTraits(
            BESTIARY_CREATURES.find((c) => c.id === combatant.creatureId)?.traits,
          ),
          hp: combatant.hp,
          hpMax: combatant.hpMax,
          combatantId: combatant.id,
          icon: "goblin",
          ...freeSpot(map, map.tokens.length),
        }),
      );
    },
    [currentMap],
  );
  /*
   * Стол игрокам ведётся и отсюда. Раньше выкладкой заведовала панель на
   * экране карт, и стоило мастеру уйти вести бой — карта у игроков застывала,
   * а их шаги копились до его возвращения. Именно во время боя стол и нужен,
   * поэтому боевой экран подключает тот же слой: панели здесь нет, но карта,
   * очередь и область уезжают игрокам, а их шаги приезжают обратно.
   */
  const playerMove = useCallback((move: TableMove) => {
    saveMaps(applyPlayerMove(loadMaps(), move));
  }, []);

  const table = useTableBroadcast({
    map: currentMap,
    title: gm.state.campaigns.find((c) => c.id === gm.state.activeCampaignId)?.name,
    battle:
      state.id === "empty"
        ? undefined
        : playerBattle(state.title, state.round, state.turnIndex, state.order),
    area: storedArea ?? undefined,
    onPlayerMove: playerMove,
  });

  /*
   * Хиты с трекера на фишки — прямо здесь, а не только в разделе «Карты».
   * Мастер бьёт противника в списке под картой, и на карте это должно быть
   * видно тотчас: перечёркнутая фишка и укоротившаяся полоса. Функция чистая
   * и возвращает исходную карту, когда менять нечего, поэтому круга
   * «карта обновила трекер, трекер обновил карту» не возникает.
   */
  useEffect(() => {
    if (!currentMap) return;
    const synced = pullTokensFromTracker(currentMap, state.order);
    if (synced === currentMap) return;
    saveMaps(replaceTokens(loadMaps(), currentMap.id, synced.tokens));
  }, [currentMap, state.order]);

  if (hydrated && (state.order.length === 0 || !journal.currentId)) {
    return (
      <div className="min-h-screen p-4">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <p className="t-card-title">Нет открытого боя</p>
            <p className="t-body mt-1 text-muted-foreground">
              Соберите столкновение и нажмите «Открыть в бою» — или вернитесь к
              одному из сохранённых.
            </p>
            <Link
              href="/encounter"
              className="tap-target mx-auto mt-4 flex w-fit items-center rounded-full bg-primary px-6 t-body font-semibold text-primary-foreground"
            >
              К генератору
            </Link>
          </div>

          {battles.length > 0 && (
            <BattleSwitcher
              battles={battles}
              currentId={journal.currentId}
              onOpen={openBattle}
              onRemove={dropBattle}
            />
          )}
        </div>
      </div>
    );
  }

  const current = state.order[state.turnIndex];
  // «Все открыты» — когда открыты все, кому есть что скрывать. Своих это не
  // касается: их имена игроки знают и без стола.
  const allRevealed = state.order
    .filter((c) => c.kind !== "player")
    .every((c) => c.revealed);

  /**
   * Инициатива за существ и опасности одним нажатием: по правилам это бросок
   * Восприятия, и бросает его мастер. Игроки называют свои числа сами, поэтому
   * их инициатива не трогается.
   */
  function rollAll() {
    const targets = initiativeTargets(state.order);
    if (targets.length === 0) {
      toast.info("Бросать не за кого: в очереди только игроки");
      return;
    }
    const dice: Record<string, number> = {};
    for (const c of targets) dice[c.id] = rollD20();
    dispatch({ type: "rollInitiative", dice });
    toast.success(
      `Инициатива брошена за ${targets.length} — игроки называют свои числа сами`,
    );
  }

  /*
   * Карта и общий вид боя.
   *
   * Раньше бой у мастера был разложен по трём страницам: очередь здесь, карта
   * в разделе «Карты», а что видят игроки — на «Столе». Одновременно карту с
   * очередью мастер не видел нигде. Теперь то же поле стоит рядом с очередью:
   * управление участниками остаётся прежним списком под картой.
   */
  const battleView = battleFromTracker(state);
  const selected = state.order.find((c) => c.id === selectedId) ?? null;
  const tokenOf = (combatantId: string | null | undefined) =>
    combatantId
      ? (currentMap?.tokens.find((t) => t.combatantId === combatantId)?.id ??
        null)
      : null;
  const currentTokenId = tokenOf(current?.id);
  const selectedTokenId = tokenOf(selectedId);


  return (
    <div className="min-h-screen">
      {/* Шапка */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur">
        {/* На телефоне четыре кнопки съедали всю ширину, и название боя
            сжималось в столбик по одному слову. Теперь оно занимает свою
            строку, а кнопки переносятся под него. */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
            <h1 className="t-card-title truncate">{state.title}</h1>
            <p className="t-caption text-muted-foreground">
              Раунд {state.round}
              {current ? ` · ходит ${current.name}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={rollAll}
            className="tap-target flex items-center gap-1.5 rounded-full bg-muted px-3 t-caption font-semibold"
          >
            <Dices className="h-4 w-4" /> Инициатива
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "sort" })}
            aria-label="Сортировать"
            className="tap-target flex h-9 w-9 items-center justify-center rounded-full bg-muted"
          >
            <ArrowDownUp className="h-4 w-4" />
          </button>
          {/* Имена противников на столе. По умолчанию скрыты — партия сначала
              опознаёт тварь, потом узнаёт, как она зовётся. Кнопка открывает и
              скрывает всех разом; поштучно — в карточке участника. */}
          {state.order.some((c) => c.kind !== "player") && (
            <button
              type="button"
              onClick={() =>
                dispatch({ type: "revealAll", value: !allRevealed })
              }
              aria-pressed={allRevealed}
              title="Показывать ли игрокам имена противников на столе"
              className={`tap-target flex items-center gap-1.5 rounded-full px-3 t-caption font-semibold ${
                allRevealed ? "bg-primary text-primary-foreground" : "bg-muted"
              }`}
            >
              {allRevealed ? (
                <Eye className="h-4 w-4" />
              ) : (
                <EyeOff className="h-4 w-4" />
              )}
              Имена
            </button>
          )}
          <button
            type="button"
            onClick={() => setGrouped((v) => !v)}
            aria-pressed={grouped}
            title="Сворачивать одинаковых существ"
            className={`tap-target flex h-9 w-9 items-center justify-center rounded-full ${
              grouped ? "bg-primary text-primary-foreground" : "bg-muted"
            }`}
          >
            <Layers className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={closeBattle}
            className="tap-target flex items-center rounded-full bg-muted px-3 t-caption font-semibold"
          >
            Завершить
          </button>
        </div>
      </header>

      {/* Стол ведётся и с этого экрана, поэтому мастеру видно, что игроки
          смотрят и в какую минуту карта уехала. Кнопок здесь нет намеренно:
          открывают и закрывают стол там же, где карту, — в разделе «Карты». */}
      {table.code && (
        <p
          className="mx-3 mt-2 flex flex-wrap items-baseline gap-x-2 rounded-lg bg-muted px-3 py-1.5 t-caption text-muted-foreground"
          data-testid="battle-table-live"
        >
          <span className="font-mono tracking-widest text-foreground">{table.code}</span>
          {table.error ? (
            <span className="text-destructive">{table.error}</span>
          ) : (
            <>
              <span>игроки видят карту и очередь</span>
              {table.at && (
                <span>обновлено в {new Date(table.at).toLocaleTimeString("ru-RU")}</span>
              )}
              {table.walked && <span>последним ходил {table.walked}</span>}
            </>
          )}
        </p>
      )}

      <BattleLog
        campaignId={
          battles.find((b) => b.id === journal.currentId)?.campaignId ?? null
        }
        round={state.round}
      />

      {battles.length > 1 && (
        <div className="px-3 pt-3">
          <BattleSwitcher
            battles={battles}
            currentId={journal.currentId}
            onOpen={openBattle}
            onRemove={dropBattle}
          />
        </div>
      )}

      <div className="px-3 pt-3">
        <BattleStage
          view={battleView}
          showRosters={false}
          sideFirstOnNarrow={false}
          exactFoeHp
          // Мастер ведёт всех сразу, поэтому очередь у него не только про
          // порядок: хиты, КД и состояния стоят прямо в ней.
          queueDetails
          selectedId={selectedId}
          onSelect={pickCombatant}
          map={
            <BattleMapPanel
              map={currentMap}
              highlightId={currentTokenId}
              // Чей ход и какие на ком состояния — прямо на фишках: очередь
              // сбоку отвечает «когда», а карта — «кто и в каком виде».
              activeName={activeName(state)}
              conditions={conditionsByName(state.order)}
              ruler
              pings={table.pings}
              selectedId={selectedTokenId}
              onSelect={(tokenId) => {
                const token = currentMap?.tokens.find((t) => t.id === tokenId);
                if (token?.combatantId) pickCombatant(token.combatantId);
              }}
              area={area}
              placedArea={placedArea}
              onAreaChange={setPlacedArea}
              onMove={(tokenId, x, y) => {
                if (!currentMap) return;
                saveMaps(moveToken(loadMaps(), currentMap.id, tokenId, x, y));
              }}
              empty="Карты для этого боя нет. Создайте её в разделе «Карты» — она появится здесь и на столе игроков."
            />
          }
          side={
            <div className="space-y-3">
              <section className="rounded-2xl border border-border bg-card p-3">
                <h2 className="t-rubric text-muted-foreground">Сейчас ходит</h2>
                {current ? (
                  <>
                    <p className="mt-1 t-card-title">{current.name}</p>
                    <p className="t-caption text-muted-foreground">
                      Раунд {state.round}
                      {current.hpMax > 0
                        ? ` · ${current.hp} из ${current.hpMax} ОЗ`
                        : ""}
                      {current.ac != null ? ` · КД ${current.ac}` : ""}
                    </p>
                    {current.conditions.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-1">
                        {current.conditions.map((c) => (
                          <li
                            key={c.name}
                            className="rounded-full bg-destructive/12 px-2 py-0.5 t-caption text-destructive"
                          >
                            {c.name}
                            {c.value != null ? ` ${c.value}` : ""}
                            {c.rounds != null ? ` (${c.rounds} р.)` : ""}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <p className="mt-1 t-body text-muted-foreground">
                    Очередь пуста — соберите бой или добавьте участников.
                  </p>
                )}
                {/* На широком экране кнопка хода живёт здесь, рядом с тем, чей
                    ход. Внизу она осталась только для телефона: там держать её
                    под большим пальцем правильно, а на мониторе полоса во всю
                    ширину перечёркивала и боковое меню, и карту. */}
                <button
                  type="button"
                  onClick={() => dispatch({ type: "nextTurn" })}
                  className="max-xl:hidden mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent t-body font-bold text-white"
                >
                  <ChevronRight className="h-5 w-5" />
                  Следующий ход
                </button>
              </section>
              <AreaPicker
                area={area}
                onChange={setArea}
                onClear={() => setPlacedArea(null)}
                cellFeet={currentMap?.cellFeet ?? 5}
                placed={placedArea !== null}
              />
              {selected ? (
                <CombatantDetails c={selected} dispatch={dispatch} />
              ) : (
                <p className="rounded-2xl border border-dashed border-border-strong p-3 t-caption text-muted-foreground">
                  Выберите участника — здесь будут его состояния, статблок и
                  действия.
                </p>
              )}
              <ConditionsCheatSheet />
            </div>
          }
          footer={
            <>
              <AddFoe dispatch={dispatch} onPlaced={placeOnMap} />
              <AddParticipant dispatch={dispatch} />
              {/* Список участников (отступ снизу под панель хода + таббар) */}
              {/* Карточками в сетку, а не строками во всю ширину: на мониторе
                  строка растягивалась на восемьсот точек ради имени слева и
                  хитов справа, и между ними была пустота. Две колонки заодно
                  показывают вдвое больше участников без прокрутки — за столом
                  это и нужно. */}
              <ul
                data-testid="combatant-list"
                className="grid grid-cols-1 gap-2 py-3 md:grid-cols-2 max-xl:pb-[150px]"
              >
        {groupCombatants(state.order, grouped).map((group) =>
          group.members.length > 1 ? (
            <CreatureGroupRow
              key={group.key}
              group={group}
              turnIndex={state.turnIndex}
              dispatch={dispatch}
            />
          ) : (
            <CombatantRow
              key={group.members[0].id}
              c={group.members[0]}
              active={
                group.indexes[0] === state.turnIndex && !group.members[0].dead
              }
              selected={selectedId === group.members[0].id}
              onSelect={pickCombatant}
              dispatch={dispatch}
            />
          )
        )}
              </ul>
            </>
          }
        />
      </div>

      {/* Панель хода — над нижней навигацией приложения */}
      <div
        className="max-xl:block xl:hidden fixed left-0 right-0 z-40 border-t border-border bg-background/95 px-4 py-3 backdrop-blur"
        style={{ bottom: "calc(76px + env(safe-area-inset-bottom, 0px))" }}
      >
        <button
          type="button"
          onClick={() => dispatch({ type: "nextTurn" })}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-base font-bold text-white"
        >
          <ChevronRight className="h-5 w-5" />
          Следующий ход
        </button>
      </div>
    </div>
  );
}

/**
 * Противник посреди боя.
 *
 * За столом это обычное дело: партия нашумела, и на шум пришли ещё двое.
 * Добавить их было нечем — соседняя кнопка заводит только своего, с именем и
 * хитами вручную. Мастеру приходилось уходить в раздел «Карты», ставить фишку
 * там и вести хиты отдельно от трекера.
 *
 * Противник приходит со своим: уровень, хиты, КД, Восприятие, портрет и
 * статблок. Если открыта карта боя — фишка встаёт и на неё, связанной с
 * участником, так что урон ходит в обе стороны, как у поставленных заранее.
 */
function AddFoe({
  dispatch,
  onPlaced,
}: {
  dispatch: React.Dispatch<import("@/lib/tracker").TrackerAction>;
  onPlaced: (combatant: Combatant) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const found = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? BESTIARY_CREATURES.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            String(c.level).includes(q) ||
            (c.traits ?? []).some((t) => t.toLowerCase().includes(q)),
        )
      : BESTIARY_CREATURES;
    // Без поиска показываем не весь бестиарий: шестьдесят карточек под
    // очередью хода — это прокрутка вместо боя.
    return q ? list.slice(0, 40) : list.slice(0, 12);
  }, [search]);

  const put = (creature: (typeof BESTIARY_CREATURES)[number]) => {
    const combatant = combatantFromCreature(creature);
    dispatch({ type: "addCombatant", combatant });
    onPlaced(combatant);
    setSearch("");
    setOpen(false);
  };

  if (!open) {
    return (
      <div className="px-3 pt-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-testid="add-foe"
          className="tap-target flex w-full items-center justify-center gap-2 rounded-full border border-dashed border-border t-caption font-semibold text-muted-foreground transition-colors hover:border-accent hover:text-accent active:bg-accent/10"
        >
          <Swords className="h-4 w-4" /> Добавить противника
        </button>
      </div>
    );
  }

  return (
    <div className="mx-3 mt-2 rounded-2xl border border-border bg-card p-3">
      <div className="flex items-center gap-2">
        <input
          autoFocus
          placeholder="Имя, уровень или признак"
          aria-label="Поиск противника"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 t-body outline-none focus-visible:border-accent"
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Закрыть выбор противника"
          className="tap-mini rounded-lg px-2 t-caption text-muted-foreground transition-colors hover:text-foreground"
        >
          Отмена
        </button>
      </div>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
        {found.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => put(c)}
              aria-label={`Добавить противника: ${c.name}`}
              className="flex w-full items-center gap-2 rounded-lg border border-border bg-background p-2 text-left transition-colors hover:border-accent hover:bg-accent/5 active:bg-accent/10"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate t-body font-medium">{c.name}</span>
                <span className="block t-caption text-muted-foreground">
                  ур. {c.level}
                  {c.hp ? ` · ${c.hp} ОЗ` : ""}
                  {c.ac != null ? ` · КД ${c.ac}` : ""}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {found.length === 0 && (
        <p className="mt-2 t-caption text-muted-foreground">
          Никого не нашлось. Попробуйте часть имени или уровень.
        </p>
      )}
    </div>
  );
}

function AddParticipant({
  dispatch,
}: {
  dispatch: React.Dispatch<import("@/lib/tracker").TrackerAction>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [hp, setHp] = useState(0);
  const [perc, setPerc] = useState(0);

  function add() {
    const nm = name.trim();
    if (!nm) return;
    const combatant: Combatant = {
      id: `pc-${Date.now()}-${Math.floor(Math.random() * 1e4)}`,
      baseName: nm,
      name: nm,
      kind: "player",
      initiative: null,
      hp,
      hpMax: hp,
      conditions: [],
      dead: false,
      perception: perc,
    };
    dispatch({ type: "addCombatant", combatant });
    setName("");
    setHp(0);
    setPerc(0);
    setOpen(false);
  }

  if (!open) {
    return (
      <div className="px-3 pt-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="tap-target flex w-full items-center justify-center gap-2 rounded-full border border-dashed border-border t-caption font-semibold text-muted-foreground"
        >
          <UserPlus className="h-4 w-4" /> Добавить участника (игрока)
        </button>
      </div>
    );
  }

  return (
    <div className="mx-3 mt-2 rounded-2xl border border-border bg-card p-3">
      <div className="grid grid-cols-3 gap-2">
        <input
          placeholder="Имя"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="col-span-3 rounded-lg border border-border bg-background px-3 py-2 t-body outline-none"
        />
        <label className="t-caption text-muted-foreground">
          Хиты
          <input
            type="number"
            value={hp}
            onChange={(e) => setHp(parseInt(e.target.value) || 0)}
            className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1.5 t-body outline-none"
          />
        </label>
        <label className="t-caption text-muted-foreground">
          Вним.
          <input
            type="number"
            value={perc}
            onChange={(e) => setPerc(parseInt(e.target.value) || 0)}
            className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-1.5 t-body outline-none"
          />
        </label>
        <button
          type="button"
          onClick={add}
          className="mt-[18px] rounded-lg bg-primary px-3 py-1.5 t-body font-semibold text-primary-foreground"
        >
          Добавить
        </button>
      </div>
    </div>
  );
}

/** Строка группы одинаковых существ: общая инициатива, раздельные хиты. */
function CreatureGroupRow({
  group,
  turnIndex,
  dispatch,
}: {
  group: CombatantGroup;
  turnIndex: number;
  dispatch: React.Dispatch<import("@/lib/tracker").TrackerAction>;
}) {
  const [expanded, setExpanded] = useState(false);
  // Группа — одинаковые существа, статблок у всех один.
  const groupStatblock = statblockFor(group.members[0]);
  const activeAt = group.indexes.indexOf(turnIndex);
  const acting = activeAt >= 0 ? group.members[activeAt] : null;
  const alive = group.members.filter((m) => !m.dead);
  const initiative = group.members[0].initiative;

  const setGroupInitiative = (value: number | null) => {
    for (const member of group.members) {
      dispatch({ type: "setInitiative", id: member.id, value });
    }
  };

  return (
    <li
      className={`rounded-2xl border bg-card p-3 ${
        acting ? "border-primary ring-2 ring-primary/40" : "border-border"
      }`}
    >
      <div className="flex items-center gap-2">
        <input
          type="number"
          aria-label={`Инициатива группы ${group.baseName}`}
          value={initiative ?? ""}
          onChange={(e) =>
            setGroupInitiative(
              e.target.value === "" ? null : parseInt(e.target.value) || 0
            )
          }
          className="h-9 w-11 shrink-0 rounded-lg border border-border bg-background text-center t-stat-sm outline-none"
        />
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="min-w-0 flex-1 text-left"
        >
          <span className="block truncate t-card-title">
            {group.baseName} ×{group.members.length}
          </span>
          <span className="block t-caption text-muted-foreground">
            {alive.length} из {group.members.length} в строю
            {acting ? ` · ходит ${acting.name}` : ""}
          </span>
        </button>
        <span className="shrink-0 t-caption text-muted-foreground">
          {expanded ? "свернуть" : "подробнее"}
        </span>
      </div>

      <ul className="mt-2 space-y-1.5">
        {group.members.map((member, i) => (
          <li
            key={member.id}
            className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 ${
              group.indexes[i] === turnIndex ? "bg-primary/10" : "bg-muted/40"
            } ${member.dead ? "opacity-50" : ""}`}
          >
            <span className="min-w-0 flex-1 truncate t-body">{member.name}</span>
            {member.hpMax > 0 ? (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Урон: ${member.name}`}
                  onClick={() =>
                    dispatch({ type: "damage", id: member.id, amount: 1 })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-muted"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  aria-label={`Хиты: ${member.name}`}
                  value={member.hp}
                  onChange={(e) =>
                    dispatch({
                      type: "setHp",
                      id: member.id,
                      value: parseInt(e.target.value) || 0,
                    })
                  }
                  className="h-7 w-11 rounded-lg border border-border bg-background text-center t-caption outline-none"
                />
                <span className="t-caption text-muted-foreground">
                  /{member.hpMax}
                </span>
                <button
                  type="button"
                  aria-label={`Лечение: ${member.name}`}
                  onClick={() =>
                    dispatch({ type: "heal", id: member.id, amount: 1 })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-muted"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : null}
            <button
              type="button"
              aria-label={`Мёртв: ${member.name}`}
              onClick={() => dispatch({ type: "toggleDead", id: member.id })}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted"
            >
              <Skull className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>

      {expanded ? (
        <div className="mt-3 border-t border-[var(--border-light)] pt-3">
          <div className="flex flex-wrap gap-2">
            <RowAction
              icon={<Copy className="h-4 w-4" />}
              label="Ещё одного"
              onClick={() =>
                dispatch({ type: "duplicate", id: group.members[0].id })
              }
            />
            <RowAction
              icon={<Trash2 className="h-4 w-4" />}
              label="Убрать последнего"
              onClick={() =>
                dispatch({
                  type: "remove",
                  id: group.members[group.members.length - 1].id,
                })
              }
              danger
            />
          </div>
          {group.members[0].ac != null || group.members[0].level != null ? (
            <div className="mt-2 flex gap-4 t-caption text-muted-foreground">
              {group.members[0].level != null && (
                <span>Ур. {group.members[0].level}</span>
              )}
              {group.members[0].ac != null && (
                <span>КД {group.members[0].ac}</span>
              )}
              {group.members[0].perception != null && (
                <span>Вним. +{group.members[0].perception}</span>
              )}
            </div>
          ) : null}
          {groupStatblock && (
            <div className="mt-3 border-t border-[var(--border-light)] pt-3">
              <CreatureStatblock
                creature={groupStatblock}
                adjustment={adjustmentOf(group.members[0], groupStatblock)}
              />
            </div>
          )}
        </div>
      ) : null}
    </li>
  );
}

function CombatantRow({
  c,
  active,
  selected = false,
  onSelect,
  dispatch,
}: {
  c: Combatant;
  active: boolean;
  /** Выбран — подробности показывает правая колонка. */
  selected?: boolean;
  onSelect?: (id: string) => void;
  dispatch: React.Dispatch<import("@/lib/tracker").TrackerAction>;
}) {
  // Справка из бестиария: показываем в подписи, что она есть.
  const statblock = statblockFor(c);
  const hpPct = c.hpMax > 0 ? Math.round((c.hp / c.hpMax) * 100) : 0;

  return (
    <li
      data-combatant={c.id}
      className={`rounded-2xl border bg-card p-3 ${
        c.dead ? "opacity-50" : ""
      } ${
        active
          ? "border-primary ring-2 ring-primary/40"
          : selected
            ? "border-accent ring-2 ring-accent/30"
            : "border-border"
      }`}
    >
      <div className="flex items-center gap-2">
        <input
          type="number"
          aria-label="Инициатива"
          value={c.initiative ?? ""}
          onChange={(e) =>
            dispatch({
              type: "setInitiative",
              id: c.id,
              value: e.target.value === "" ? null : parseInt(e.target.value) || 0,
            })
          }
          className="h-9 w-11 shrink-0 rounded-lg border border-border bg-background text-center t-stat-sm outline-none"
        />
        <button
          type="button"
          aria-pressed={selected}
          aria-label={`Подробности: ${c.name}`}
          onClick={() => onSelect?.(c.id)}
          className="min-w-0 flex-1 text-left"
        >
          <span className="block truncate t-card-title">{c.name}</span>
          <span className="block t-caption text-muted-foreground">
            {statblock ? "статблок · " : ""}
            {c.kind === "hazard"
              ? `опасность${c.level != null ? ` · ур. ${c.level}` : ""}`
              : c.kind === "player"
                ? "игрок"
                : `существо${c.level != null ? ` · ур. ${c.level}` : ""}`}
          </span>
        </button>
        {/* HP */}
        {c.hpMax > 0 ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="Урон"
              onClick={() => dispatch({ type: "damage", id: c.id, amount: 1 })}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-muted"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              aria-label="Текущие хиты"
              value={c.hp}
              onChange={(e) =>
                dispatch({ type: "setHp", id: c.id, value: parseInt(e.target.value) || 0 })
              }
              className="h-8 w-12 rounded-lg border border-border bg-background text-center t-body outline-none"
            />
            <span className="t-caption text-muted-foreground">/{c.hpMax}</span>
            <button
              type="button"
              aria-label="Лечение"
              onClick={() => dispatch({ type: "heal", id: c.id, amount: 1 })}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-muted"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>

      {c.hpMax > 0 ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${hpPct}%`, background: "var(--pine-500)" }}
          />
        </div>
      ) : null}

      {/* Состояния */}
      {c.conditions.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {c.conditions.map((cond) => (
            <button
              key={cond.name}
              type="button"
              onClick={() => dispatch({ type: "removeCondition", id: c.id, name: cond.name })}
              className="rounded-full bg-[var(--copper-600)]/15 px-2.5 py-1 t-caption font-semibold text-[var(--copper-600)]"
            >
              {cond.name}
              {cond.value != null ? ` ${cond.value}` : ""}
              {cond.rounds != null ? ` · ${cond.rounds}р` : ""} ✕
            </button>
          ))}
        </div>
      ) : null}


    </li>
  );
}

/**
 * Всё про одного выбранного участника: числа, состояния со сроком, статблок и
 * действия.
 *
 * Раньше это раскрывалось прямо в его строке и занимало половину экрана,
 * выталкивая остальных участников за нижний край — а во время боя нужно и то,
 * и другое сразу: чем бьёт этот гоблин и что происходит с остальными. Теперь
 * подробности живут в правой колонке, которая у мастера всё равно пустовала,
 * а список остаётся списком.
 */
function CombatantDetails({
  c,
  dispatch,
}: {
  c: Combatant;
  dispatch: React.Dispatch<import("@/lib/tracker").TrackerAction>;
}) {
  // Длительность для следующего добавляемого состояния: пусто — держится вручную.
  const [rounds, setRounds] = useState("");
  const statblock = statblockFor(c);

  return (
    <section className="rounded-2xl border border-border bg-card p-3">
      <header className="mb-2 flex items-baseline gap-2">
        <h2 className="min-w-0 flex-1 truncate t-card-title">{c.name}</h2>
        <span className="shrink-0 t-caption text-muted-foreground">
          {c.kind === "hazard"
            ? "опасность"
            : c.kind === "player"
              ? "игрок"
              : "существо"}
          {c.level != null ? ` · ур. ${c.level}` : ""}
        </span>
      </header>
      <div className="space-y-3">

          {/* Быстрые состояния */}
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CONDITIONS.map((def) => (
                <button
                  key={def.key}
                  type="button"
                  onClick={() => {
                    const parsed = parseInt(rounds, 10);
                    dispatch({
                      type: "addCondition",
                      id: c.id,
                      name: def.name,
                      key: def.key,
                      value: def.valued ? 1 : undefined,
                      rounds:
                        Number.isFinite(parsed) && parsed > 0 ? parsed : undefined,
                    });
                  }}
                  className="rounded-full border border-border px-2.5 py-1 t-caption"
                >
                  + {def.name}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 t-caption text-muted-foreground">
              Длительность
              <input
                type="number"
                min={1}
                max={99}
                value={rounds}
                onChange={(e) => setRounds(e.target.value)}
                aria-label="Длительность состояния в раундах"
                placeholder="—"
                className="h-8 w-16 rounded-lg border border-border bg-background text-center t-body outline-none"
              />
              раунд(ов), пусто — до снятия вручную
            </label>
          </div>
          {/* Статблок */}
          {(c.ac != null || c.speed != null) && (
            <div className="flex gap-4 t-caption text-muted-foreground">
              {c.ac != null && <span>КД {c.ac}</span>}
              {c.perception != null && <span>Вним. +{c.perception}</span>}
              {c.speed != null && <span>Скорость {c.speed} фт</span>}
            </div>
          )}
          {statblock && (
            <div className="border-t border-[var(--border-light)] pt-3">
              <CreatureStatblock
                creature={statblock}
                adjustment={adjustmentOf(c, statblock)}
              />
            </div>
          )}
          {/* Действия */}
          <div className="flex flex-wrap gap-2">
            <RowAction icon={<Skull className="h-4 w-4" />} label={c.dead ? "Оживить" : "Мёртв"} onClick={() => dispatch({ type: "toggleDead", id: c.id })} />
            {c.kind !== "player" && (
              // Имя противника игроки видят, только когда мастер его открыл:
              // до этого на столе он «Противник 1». Открывают, когда партия
              // опознала тварь.
              <RowAction
                icon={
                  c.revealed ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )
                }
                label={c.revealed ? "Имя открыто" : "Открыть имя"}
                onClick={() => dispatch({ type: "toggleRevealed", id: c.id })}
              />
            )}
            {c.kind === "creature" && (
              <RowAction icon={<Copy className="h-4 w-4" />} label="Дублировать" onClick={() => dispatch({ type: "duplicate", id: c.id })} />
            )}
            <RowAction icon={<ChevronUp className="h-4 w-4" />} label="Выше" onClick={() => dispatch({ type: "move", id: c.id, dir: -1 })} />
            <RowAction icon={<ChevronDown className="h-4 w-4" />} label="Ниже" onClick={() => dispatch({ type: "move", id: c.id, dir: 1 })} />
            <RowAction icon={<Trash2 className="h-4 w-4" />} label="Убрать" onClick={() => dispatch({ type: "remove", id: c.id })} danger />
          </div>
      </div>
    </section>
  );
}

function RowAction({
  icon,
  label,
  onClick,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 t-caption font-semibold ${
        danger ? "border-destructive/40 text-destructive" : "border-border"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
