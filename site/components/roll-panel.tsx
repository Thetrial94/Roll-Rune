"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Dices, X, Sparkles, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { rollD20, DEGREE_LABEL } from "@/lib/hidden-rolls";
import {
  rollCheck,
  pushRoll,
  signed,
  describeRoll,
  ROLL_MODE_LABEL,
  type CheckKind,
  type RollMode,
  type RollResult,
} from "@/lib/character-rolls";
import {
  conditionEffects,
  mergeConditions,
  type SheetConditionValues,
  skillPenalty,
  type ConditionEffects,
} from "@/lib/character-conditions";
import {
  conditionsOf,
  subscribeConditions,
  getConditionsSnapshot,
  getConditionsServerSnapshot,
} from "@/lib/conditions-store";
import {
  activeCombatFor,
  logToActiveCombat,
  savePlayerCombats,
  subscribePlayerCombats,
  getPlayerCombatsSnapshot,
  getPlayerCombatsServerSnapshot,
} from "@/lib/player-combat-store";
import { multipleAttackPenalty } from "@/lib/combat-session";

/** Что именно бросают: от этого зависит, какие состояния мешают броску. */
export type RollSlot =
  | { type: "skill"; name: string }
  | { type: "save"; save: "fortitude" | "reflex" | "will" }
  | { type: "perception" }
  | { type: "attack"; ranged?: boolean }
  | { type: "flat" };

interface RollContextValue {
  roll: (label: string, slot: RollSlot, modifier: number) => void;
  log: RollResult[];
  effects: ConditionEffects | null;
  /** Броски доступны только внутри провайдера. */
  enabled: boolean;
}

const RollContext = createContext<RollContextValue>({
  roll: () => {},
  log: [],
  effects: null,
  enabled: false,
});

export function useRolls(): RollContextValue {
  return useContext(RollContext);
}

/** Поправка от состояний к конкретному броску. */
export function slotPenalty(fx: ConditionEffects, slot: RollSlot): number {
  switch (slot.type) {
    case "skill":
      return skillPenalty(fx, slot.name);
    case "save":
      return fx[slot.save];
    case "perception":
      return fx.perception;
    case "attack":
      return slot.ranged ? fx.attackRanged : fx.attackMelee;
    default:
      return 0;
  }
}

const SLOT_KIND: Record<RollSlot["type"], CheckKind> = {
  skill: "skill",
  save: "save",
  perception: "perception",
  attack: "attack",
  flat: "flat",
};

/**
 * Броски с листа персонажа: сложность и режим задаются один раз в панели,
 * а дальше каждый бросок — одно нажатие по значению навыка, спасброска или
 * попадания. Состояния персонажа входят в бросок сами, а атаки получают штраф
 * за серию из идущего боя — тот же счётчик, что и на боевом экране.
 */
/**
 * Пустой список одним объектом на всё приложение.
 *
 * Значение по умолчанию `[]` создаёт новый массив на каждую отрисовку, и
 * зависящие от него памятки пересчитываются впустую — а вместе с ними меняется
 * и всё, что от них зависит.
 */
const NO_TABLE_CONDITIONS: { key: string; value?: number }[] = [];

export function RollProvider({
  children,
  characterId = null,
  sheet,
  fromTable = NO_TABLE_CONDITIONS,
}: {
  children: ReactNode;
  characterId?: string | null;
  /**
   * «Умирает» и «Ранен» с листа персонажа: их значение хранится там, а не в
   * столе, и без него бросок умирающего шёл бы без штрафа за беспамятство.
   */
  sheet?: SheetConditionValues;
  /**
   * Состояния, которые повесил мастер: они приезжают со стола и считаются
   * наравне со своими. Раньше «Напуган 2» от мастера доходил до игрока только
   * подписью и на броски не влиял.
   */
  fromTable?: { key: string; value?: number }[];
}) {
  const [log, setLog] = useState<RollResult[]>([]);
  const [dcInput, setDcInput] = useState("");
  const [mode, setMode] = useState<RollMode>("normal");
  // Серия атак вне боя: на боевом экране её ведёт сам бой.
  const [localStrikes, setLocalStrikes] = useState(0);

  const conditionsState = useSyncExternalStore(
    subscribeConditions,
    getConditionsSnapshot,
    getConditionsServerSnapshot,
  );
  const combats = useSyncExternalStore(
    subscribePlayerCombats,
    getPlayerCombatsSnapshot,
    getPlayerCombatsServerSnapshot,
  );

  const conditions = useMemo(() => {
    const own = mergeConditions(conditionsOf(conditionsState, characterId), sheet);
    if (fromTable.length === 0) return own;
    // Своё состояние главнее: если игрок уже отметил «Напуган 2» у себя, а
    // мастер прислал «Напуган 1», дважды штраф не считается.
    const have = new Set(own.map((c) => c.key));
    return [...own, ...fromTable.filter((c) => !have.has(c.key))];
  }, [conditionsState, characterId, sheet, fromTable]);
  const effects = useMemo(() => conditionEffects(conditions), [conditions]);

  const activeCombat = characterId
    ? activeCombatFor(combats, characterId)
    : null;
  const strikes = activeCombat?.state.strikeCount ?? localStrikes;

  const roll = useCallback(
    (label: string, slot: RollSlot, modifier: number) => {
      const parsed = parseInt(dcInput, 10);
      const dc = Number.isFinite(parsed) && parsed > 0 ? parsed : null;

      const penalty = slotPenalty(effects, slot);
      const isAttack = slot.type === "attack";
      // Название удара — это название оружия, поэтому штраф за серию сразу
      // знает про ловкое оружие: у него −4 / −8 вместо −5 / −10.
      const map = isAttack ? -multipleAttackPenalty(strikes, label) : 0;

      const notes: string[] = [];
      if (penalty !== 0) notes.push(...effects.notes);
      if (map !== 0) notes.push(`Серия атак: ${map}`);

      const result = rollCheck(
        {
          label,
          kind: SLOT_KIND[slot.type],
          modifier,
          dc,
          mode,
          conditionPenalty: penalty,
          mapPenalty: map,
          notes,
        },
        rollD20,
        Date.now(),
      );

      setLog((prev) => pushRoll(prev, result));

      // Бросок уходит в журнал идущего боя — лента боя одна на всё.
      if (characterId) {
        const text = describeRoll(result) + degreeSuffix(result);
        const next = logToActiveCombat(
          combats,
          characterId,
          { id: result.id, text, at: result.at },
          { strike: isAttack },
        );
        if (next !== combats) savePlayerCombats(next);
        else if (isAttack) setLocalStrikes((n) => n + 1);
      } else if (isAttack) {
        setLocalStrikes((n) => n + 1);
      }
    },
    [dcInput, mode, effects, strikes, characterId, combats],
  );

  const value = useMemo(
    () => ({ roll, log, effects, enabled: true }),
    [roll, log, effects],
  );

  return (
    <RollContext.Provider value={value}>
      {children}
      <RollLog
        log={log}
        dcInput={dcInput}
        onDcChange={setDcInput}
        mode={mode}
        onModeChange={setMode}
        onClear={() => setLog([])}
        strikes={strikes}
        onResetStrikes={
          activeCombat ? undefined : () => setLocalStrikes(0)
        }
        inCombat={!!activeCombat}
        conditionNotes={effects.notes}
      />
    </RollContext.Provider>
  );
}

function degreeSuffix(result: RollResult): string {
  return result.degree ? ` — ${DEGREE_LABEL[result.degree].toLowerCase()}` : "";
}

const DEGREE_STYLE: Record<string, string> = {
  criticalSuccess: "text-primary font-bold",
  success: "text-primary",
  failure: "text-muted-foreground",
  criticalFailure: "text-destructive font-semibold",
};

function RollLog({
  log,
  dcInput,
  onDcChange,
  mode,
  onModeChange,
  onClear,
  strikes,
  onResetStrikes,
  inCombat,
  conditionNotes,
}: {
  log: RollResult[];
  dcInput: string;
  onDcChange: (value: string) => void;
  mode: RollMode;
  onModeChange: (mode: RollMode) => void;
  onClear: () => void;
  strikes: number;
  onResetStrikes?: () => void;
  inCombat: boolean;
  conditionNotes: string[];
}) {
  const [open, setOpen] = useState(false);
  const last = log[0];

  return (
    <div
      className="fixed bottom-16 right-3 z-40 w-[min(20rem,calc(100vw-1.5rem))] sm:bottom-4"
      data-testid="roll-panel"
    >
      {open ? (
        <div className="rounded-2xl border bg-card/95 p-3 shadow-lg backdrop-blur">
          <div className="mb-2 flex items-center gap-2">
            <Dices className="h-4 w-4 text-primary" />
            <span className="flex-1 t-body font-semibold">Броски</span>
            <button
              type="button"
              aria-label="Свернуть броски"
              onClick={() => setOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-2 flex items-center gap-2">
            <Input
              className="h-8"
              type="number"
              min={1}
              placeholder="Сложность"
              aria-label="Сложность проверки"
              value={dcInput}
              onChange={(e) => onDcChange(e.target.value)}
            />
            {log.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                aria-label="Очистить журнал бросков"
                onClick={onClear}
                className="h-8 px-2 t-caption"
              >
                Очистить
              </Button>
            )}
          </div>

          <div className="mb-2 flex gap-1.5">
            {(["normal", "fortune", "misfortune"] as RollMode[]).map(
              (value) => (
                <Button
                  key={value}
                  size="sm"
                  variant={mode === value ? "default" : "outline"}
                  aria-label={`Режим броска: ${ROLL_MODE_LABEL[value]}`}
                  onClick={() => onModeChange(value)}
                  className="h-7 flex-1 px-1 t-caption"
                >
                  {ROLL_MODE_LABEL[value]}
                </Button>
              ),
            )}
          </div>

          <div
            className="mb-2 flex items-center gap-2 t-caption text-muted-foreground"
            data-testid="roll-map"
          >
            <span>
              Серия атак: {strikes} · штраф{" "}
              <span className="font-semibold text-foreground">
                {signed(-multipleAttackPenalty(strikes))}
              </span>
            </span>
            {onResetStrikes && strikes > 0 && (
              <button
                type="button"
                aria-label="Сбросить серию атак"
                onClick={onResetStrikes}
                className="ml-auto flex items-center gap-1 rounded border px-1.5 py-0.5"
              >
                <RotateCcw className="h-3 w-3" />
                Сброс
              </button>
            )}
            {inCombat && (
              <span className="ml-auto text-primary">бой идёт</span>
            )}
          </div>

          {conditionNotes.length > 0 && (
            <ul
              className="mb-2 space-y-0.5 rounded-lg bg-destructive/10 px-2 py-1 t-caption text-destructive"
              data-testid="roll-conditions"
            >
              {conditionNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}

          {log.length === 0 ? (
            <p className="t-caption text-muted-foreground">
              Нажмите по значению навыка, спасброска, Внимания или попадания —
              бросок появится здесь. Если задать сложность, посчитается и
              степень успеха.
            </p>
          ) : (
            <ul
              className="max-h-56 space-y-1 overflow-auto"
              data-testid="roll-log"
            >
              {log.map((result) => (
                <li
                  key={result.id}
                  className="rounded-lg bg-muted/60 px-2 py-1 t-caption"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="flex-1 truncate font-medium">
                      {result.label}
                    </span>
                    <span
                      className="font-bold"
                      data-testid={`roll-total-${result.id}`}
                    >
                      {result.total}
                    </span>
                  </div>
                  <div className="t-caption text-muted-foreground">
                    к20: {result.die}
                    {result.dice.length > 1 &&
                      ` (из ${result.dice.join(" и ")})`}{" "}
                    {signed(result.modifier)}
                    {result.dc !== null && ` · против ${result.dc}`}
                    {result.degree && (
                      <span className={` ${DEGREE_STYLE[result.degree]}`}>
                        {" "}
                        · {DEGREE_LABEL[result.degree]}
                      </span>
                    )}
                  </div>
                  {(result.conditionPenalty !== 0 ||
                    result.mapPenalty !== 0) && (
                    <div className="t-caption text-destructive">
                      {result.conditionPenalty !== 0 &&
                        `состояния ${signed(result.conditionPenalty)}`}
                      {result.conditionPenalty !== 0 &&
                        result.mapPenalty !== 0 &&
                        " · "}
                      {result.mapPenalty !== 0 &&
                        `серия ${signed(result.mapPenalty)}`}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        // На телефоне это кружок со значком: широкая плашка висела поверх
        // листа и закрывала первую плитку характеристик. Последний бросок
        // подписан на экранах, где для подписи есть место.
        <button
          type="button"
          aria-label="Показать броски"
          onClick={() => setOpen(true)}
          className="ml-auto flex h-12 w-12 items-center justify-center gap-2 rounded-full border bg-card/95 shadow-lg backdrop-blur sm:h-auto sm:w-auto sm:px-3 sm:py-2 sm:t-body"
        >
          <Dices className="h-5 w-5 text-primary sm:h-4 sm:w-4" />
          {last ? (
            <span className="max-sm:hidden">
              <span className="font-semibold">{last.total}</span>
              <span className="text-muted-foreground"> · {last.label}</span>
            </span>
          ) : (
            <span className="max-sm:hidden text-muted-foreground">Броски</span>
          )}
        </button>
      )}
    </div>
  );
}

/** Значение на листе, по которому можно кинуть кость. */
export function RollableValue({
  label,
  slot,
  modifier,
  children,
  className,
}: {
  label: string;
  slot: RollSlot;
  modifier: number;
  children: ReactNode;
  className?: string;
}) {
  const { roll, enabled, effects } = useRolls();

  // Вне провайдера (например, на карточке персонажа в меню) значение остаётся
  // обычным текстом — нажимать не на что.
  if (!enabled) return <>{children}</>;

  const penalty = effects ? slotPenalty(effects, slot) : 0;
  const hint =
    penalty !== 0
      ? `Кинуть ${label} (${signed(modifier)}, состояния ${signed(penalty)})`
      : `Кинуть ${label} (${signed(modifier)})`;

  return (
    <button
      type="button"
      aria-label={`Бросок: ${label}`}
      title={hint}
      onClick={() => roll(label, slot, modifier)}
      className={`group inline-flex items-center gap-1 rounded px-1 transition-colors hover:bg-primary/10 max-sm:min-h-[32px] ${className ?? ""}`}
    >
      {children}
      <Sparkles
        className={`h-3 w-3 shrink-0 transition-colors group-hover:text-primary ${penalty !== 0 ? "text-destructive" : "text-primary/0"}`}
      />
    </button>
  );
}
