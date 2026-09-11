"use client";

import type { ReactNode } from "react";
import { ChevronRight, Shield, Skull, WifiOff } from "lucide-react";

import {
  HEALTH_BAND_LABEL,
  conditionLabel,
  healthBand,
  healthShare,
  participantsBySide,
  upcomingTurns,
  type BattleParticipant,
  type BattleView,
} from "@/lib/battle";

/**
 * Общий каркас боевого экрана — один на игрока и на мастера.
 *
 * Раньше боевого экрана как такового не было ни у кого. У игрока `/combat`
 * показывал одну колонку — ту же, что на телефоне, растянутую на всю ширину:
 * ни карты, ни противников, ни очереди хода, только он сам. У мастера бой был
 * разложен по трём отдельным страницам — трекер, карты и стол игроков, — и
 * карту вместе с очередью он не видел нигде.
 *
 * Здесь одна раскладка на обе роли: очередь хода слева, карта в середине,
 * роль-зависимая панель справа, состав под картой. На узком экране всё
 * складывается в столбец, и очередь становится горизонтальной полосой —
 * порядок хода нужен всегда, даже когда места нет.
 *
 * Полосы этой, однако, не хватало. На телефоне над ней встаёт панель роли —
 * у игрока это его собственная карточка во весь экран, — и очередь уезжала
 * под сгиб: на первом экране оставалась одна строка «ходит Мираэль». Игрок,
 * который видит, когда его ход, готовится заранее, и стол идёт быстрее.
 * Поэтому сверху прилипает узкая строка `TurnStrip`: «сейчас — Гоблин,
 * следом — вы». На широком экране она не нужна: там очередь стоит столбцом
 * и видна целиком.
 */

export function BattleStage({
  view,
  map,
  side,
  onSelect,
  selectedId,
  /** Показывать ли точные хиты противников: у мастера да, у игрока нет. */
  exactFoeHp = false,
  queueDetails = false,
  showRosters = true,
  sideFirstOnNarrow = true,
  footer,
}: {
  view: BattleView;
  /** Карта боя — её рисует вызывающий экран. */
  map: ReactNode;
  /** Панель роли: карточка персонажа у игрока, управление у мастера. */
  side: ReactNode;
  onSelect?: (id: string) => void;
  selectedId?: string | null;
  exactFoeHp?: boolean;
  /**
   * Дописывать в очередь числа: хиты, КД и висящие состояния. Мастеру это
   * нужно постоянно — он ведёт всех сразу; игроку хватает имени и полоски,
   * а точных хитов противника он и не должен видеть.
   */
  queueDetails?: boolean;
  /**
   * Показывать встроенные составы. Мастер выключает их: у него под картой
   * стоит свой список участников — с хитами, состояниями и статблоками, — и
   * второй, краткий, был бы повтором.
   */
  showRosters?: boolean;
  /**
   * Поднимать ли панель роли над картой, когда колонки сложились в столбец.
   * Игроку — да: на телефоне ему нужна своя карточка, а не карта. Мастеру —
   * нет: у него в панели только справка о текущем ходе, а карту он ищет
   * первым делом.
   */
  sideFirstOnNarrow?: boolean;
  footer?: ReactNode;
}) {
  const { allies, foes } = participantsBySide(view);
  const current = view.order[view.turnIndex] ?? null;
  const next = view.order.length > 1
    ? view.order[(view.turnIndex + 1) % view.order.length]
    : null;

  return (
    // Крайние колонки заданы через minmax, а не жёсткой шириной: с жёсткой
    // сетка не влезала в свою рамку и правый столбец на пятнадцать точек
    // выходил за отступ страницы.
    <div className="grid gap-3 xl:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_minmax(0,20rem)] xl:items-start">
      {/* Ближайшие ходы. Только на узком экране и всегда первой строкой:
          что бы ни стояло ниже, ответ на «когда я хожу» виден сразу. */}
      <TurnStrip view={view} onSelect={onSelect} />

      {/* Очередь хода. На широком экране — столбцом слева, на узком —
          горизонтальной полосой сверху: порядок нужен всегда. */}
      <section
        aria-label="Очередь хода"
        className="rounded-2xl border border-border bg-card p-2 xl:sticky xl:top-3"
      >
        <header className="mb-2 flex items-baseline justify-between px-1">
          <span className="t-rubric text-muted-foreground">Очередь</span>
          <span className="t-caption text-muted-foreground">
            раунд {view.round}
          </span>
        </header>
        <ol className="flex gap-1.5 overflow-x-auto xl:flex-col xl:overflow-visible">
          {view.order.map((p, index) => (
            <li key={p.id} className="shrink-0 xl:shrink">
              <TurnRow
                participant={p}
                active={index === view.turnIndex}
                next={next != null && p.id === next.id}
                details={queueDetails}
                onSelect={onSelect}
                selected={selectedId === p.id}
              />
            </li>
          ))}
          {view.order.length === 0 && (
            <li className="px-1 t-caption text-muted-foreground">
              Участников пока нет.
            </li>
          )}
        </ol>
      </section>

      {/* Карта — то, ради чего экран и нужен, поэтому она в середине и
          занимает всё оставшееся место. */}
      <div className="min-w-0 space-y-3">
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          {map}
        </div>

        {showRosters && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Roster
              title="Свои"
              participants={allies}
              exact
              onSelect={onSelect}
              selectedId={selectedId}
              currentId={current?.id ?? null}
            />
            <Roster
              title="Противники"
              participants={foes}
              exact={exactFoeHp}
              onSelect={onSelect}
              selectedId={selectedId}
              currentId={current?.id ?? null}
            />
          </div>
        )}

        {footer}
      </div>

      {/* На узком экране панель роли может идти сразу после очереди: игроку
          нужна своя карточка, а не карта — по карте он смотрит на общий экран
          или на стол. На широком она всегда в правой колонке. */}
      <div
        className={`min-w-0 xl:sticky xl:top-3 ${
          sideFirstOnNarrow ? "max-xl:order-first" : ""
        }`}
      >
        {side}
      </div>
    </div>
  );
}

/**
 * Ближайшие ходы одной строкой — «сейчас» и «следом».
 *
 * Показывается только на узком экране: на широком очередь стоит столбцом и
 * видна целиком. Строка прилипает к верху, потому что вопрос «скоро ли мой
 * ход» задают не один раз за бой, а всё время, и ответ не должен зависеть от
 * того, докуда игрок долистал свою карточку.
 *
 * Номера раунда здесь нет намеренно: на 390 точках строка с ним не влезала и
 * уезжала под горизонтальную прокрутку вместе с хвостом «и ещё N». Раунд стоит
 * в шапке экрана и в заголовке очереди — а «когда мой ход» больше нигде.
 */
function TurnStrip({
  view,
  onSelect,
}: {
  view: BattleView;
  onSelect?: (id: string) => void;
}) {
  const soon = upcomingTurns(view, 2);
  if (soon.length === 0) return null;
  const rest = view.order.length - soon.length;

  return (
    <section
      aria-label="Ближайшие ходы"
      className="sticky top-0 z-10 flex items-center gap-2 overflow-x-auto rounded-xl border border-border bg-card/95 px-2 py-1.5 backdrop-blur max-xl:order-first xl:hidden"
    >
      {soon.map((p, index) => (
        <span key={p.id} className="flex shrink-0 items-center gap-2">
          {index > 0 && (
            <ChevronRight
              className="h-3 w-3 shrink-0 text-muted-foreground"
              aria-hidden
            />
          )}
          <button
            type="button"
            onClick={() => onSelect?.(p.id)}
            className={`press flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-left transition-colors max-sm:min-h-[32px] ${
              index === 0 ? "bg-primary/12" : "hover:bg-primary/5"
            } ${p.dead ? "opacity-50" : ""}`}
          >
            <span className="t-caption text-muted-foreground">
              {index === 0 ? "сейчас" : "следом"}
            </span>
            <span
              className={`max-w-[8rem] truncate t-caption font-semibold ${
                p.isSelf ? "text-accent" : ""
              }`}
            >
              {p.isSelf ? "вы" : p.name}
            </span>
          </button>
        </span>
      ))}
      {rest > 0 && (
        <span className="shrink-0 t-caption text-muted-foreground">
          и ещё {rest}
        </span>
      )}
    </section>
  );
}

function TurnRow({
  participant,
  active,
  next,
  details,
  selected,
  onSelect,
}: {
  participant: BattleParticipant;
  active: boolean;
  /** Ходит следующим — подпись, чтобы игрок готовился заранее. */
  next: boolean;
  /** Дописывать хиты, КД и состояния — мастеру. */
  details: boolean;
  selected: boolean;
  onSelect?: (id: string) => void;
}) {
  const foe = participant.side === "foe" || participant.side === "hazard";
  return (
    <button
      type="button"
      onClick={() => onSelect?.(participant.id)}
      aria-current={active ? "true" : undefined}
      aria-label={`${participant.name}, инициатива ${participant.initiative ?? "не брошена"}${next ? ", ходит следующим" : ""}`}
      className={`press tap-target flex w-28 items-center gap-2 rounded-xl border px-2 text-left transition-colors xl:w-full ${
        active
          ? "border-primary bg-primary/12"
          : selected
            ? "border-accent bg-accent/10"
            : "border-transparent hover:bg-primary/5"
      } ${participant.dead ? "opacity-50" : ""}`}
    >
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full t-caption font-bold ${
          foe
            ? "bg-destructive/15 text-destructive"
            : "bg-primary/15 text-primary"
        }`}
      >
        {participant.initiative ?? "—"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1">
          <span className="truncate t-caption font-medium">
            {participant.name}
          </span>
          {next && (
            <span className="hidden shrink-0 t-caption text-muted-foreground xl:inline">
              следом
            </span>
          )}
          {participant.dead && (
            <Skull className="h-3 w-3 shrink-0 text-muted-foreground" />
          )}
          {participant.offline && (
            <WifiOff className="h-3 w-3 shrink-0 text-muted-foreground" />
          )}
        </span>
        {participant.hpMax > 0 && <HpBar participant={participant} />}
        {/* Числа только в столбце: в горизонтальной полосе на них нет места,
            а на телефоне мастер и так открывает карточку участника. */}
        {details && (
          <span className="hidden xl:block">
            <span className="flex items-baseline gap-1.5 t-caption tabular-nums text-muted-foreground">
              {participant.hpMax > 0 && (
                <span>
                  {participant.hp}/{participant.hpMax}
                </span>
              )}
              {participant.ac != null && <span>КД {participant.ac}</span>}
            </span>
            {participant.conditions.length > 0 && (
              <span className="mt-0.5 flex flex-wrap gap-0.5">
                {participant.conditions.slice(0, 2).map((c) => (
                  <span
                    key={c.name}
                    className="rounded-full bg-destructive/12 px-1 t-caption text-destructive"
                  >
                    {conditionLabel(c)}
                  </span>
                ))}
                {participant.conditions.length > 2 && (
                  <span className="t-caption text-muted-foreground">
                    +{participant.conditions.length - 2}
                  </span>
                )}
              </span>
            )}
          </span>
        )}
      </span>
    </button>
  );
}

function HpBar({ participant }: { participant: BattleParticipant }) {
  const share = healthShare(participant.hp, participant.hpMax);
  return (
    <span className="mt-0.5 block h-1 w-full overflow-hidden rounded-full bg-muted">
      <span
        className={`block h-full rounded-full ${
          share > 0.5
            ? "bg-primary"
            : share > 0.25
              ? "bg-chart-4"
              : "bg-destructive"
        }`}
        style={{ width: `${Math.round(share * 100)}%` }}
      />
    </span>
  );
}

function Roster({
  title,
  participants,
  exact,
  onSelect,
  selectedId,
  currentId,
}: {
  title: string;
  participants: BattleParticipant[];
  /** Точные хиты или грубая ступень — противников игрок видит на глаз. */
  exact: boolean;
  onSelect?: (id: string) => void;
  selectedId?: string | null;
  currentId: string | null;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-3">
      <h2 className="mb-2 t-rubric text-muted-foreground">{title}</h2>
      {participants.length === 0 ? (
        <p className="t-caption text-muted-foreground">Пусто.</p>
      ) : (
        <ul className="space-y-1.5">
          {participants.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onSelect?.(p.id)}
                className={`press tap-target w-full rounded-lg border px-2 py-1 text-left transition-colors ${
                  selectedId === p.id
                    ? "border-accent bg-accent/10"
                    : p.id === currentId
                      ? "border-primary bg-primary/10"
                      : "border-transparent hover:bg-primary/5"
                } ${p.dead ? "opacity-50" : ""}`}
              >
                <span className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate t-caption font-medium">
                    {p.name}
                  </span>
                  {p.ac != null && exact && (
                    <span className="flex shrink-0 items-center gap-0.5 t-caption text-muted-foreground">
                      <Shield className="h-3 w-3" />
                      {p.ac}
                    </span>
                  )}
                  <span className="shrink-0 t-caption tabular-nums text-muted-foreground">
                    {p.hpMax > 0
                      ? exact
                        ? `${p.hp}/${p.hpMax}`
                        : HEALTH_BAND_LABEL[healthBand(p.hp, p.hpMax)]
                      : "—"}
                  </span>
                </span>
                {p.hpMax > 0 && <HpBar participant={p} />}
                {p.conditions.length > 0 && (
                  <span className="mt-1 flex flex-wrap gap-1">
                    {p.conditions.map((c) => (
                      <span
                        key={c.name}
                        className="rounded-full bg-destructive/12 px-1.5 t-caption text-destructive"
                      >
                        {conditionLabel(c)}
                      </span>
                    ))}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
