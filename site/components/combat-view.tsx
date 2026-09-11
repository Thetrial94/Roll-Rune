"use client";

import {
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import {
  Check,
  ChevronRight,
  CornerUpLeft,
  Crosshair,
  Ghost,
  Hourglass,
  Minus,
  Plus,
  Radio,
  RefreshCw,
  RotateCw,
  Shield as ShieldIcon,
  Skull,
  Smartphone,
  Swords,
  Users,
  X,
} from "lucide-react";

import { BattleStage } from "@/components/battle-stage";
import {
  battleFromSession,
  neededRoll,
  type BattleView,
} from "@/lib/battle";
import { ActionHints } from "@/components/action-hints";
import { CombatSpells } from "@/components/combat-spells";
import { CombatConsumables } from "@/components/combat-consumables";
import { CombatFeats } from "@/components/combat-feats";
import {
  combatReducer,
  hasOrderConflict,
  multipleAttackPenalty,
  rollD20,
  signed,
  NullTransport,
  type CombatState,
  type CombatTransport,
} from "@/lib/combat-session";

/**
 * Боевой режим — единственный экран, нужный во время схватки.
 *
 * Хиты, три действия PF2e, штраф за серию атак, состояния, очередь
 * инициативы и журнал. Расчёты попаданий приходят готовыми из
 * lib/attack-utils.ts — здесь только вычитается штраф за серию.
 *
 * Тёмная подложка не наследует тему приложения (.combat-surface):
 * экран не должен слепить за столом.
 */

export interface CombatWeapon {
  name: string;
  /** Итоговый бонус попадания без учёта серии атак. */
  bonus: number;
  damage: string;
  traits?: string;
  ranged?: boolean;
}

export interface CombatViewProps {
  initialState: CombatState;
  weapons: CombatWeapon[];
  /** Не передан — экран работает в режиме "только у меня". */
  transport?: CombatTransport;
  tableName?: string;
  /** Сообщает наружу каждое изменение боя — для сохранения в журнал. */
  onStateChange?: (state: CombatState) => void;
  /** Блок управления сохранёнными боями, показывается в панели. */
  sessionPanel?: ReactNode;
  /**
   * Карта боя. Приходит снаружи: игрок видит поле мастера, и брать его должен
   * тот, кто знает про синхронизацию, а не сам боевой экран.
   */
  battleMap?: ReactNode;
  /** Чей это бой: по нему берутся ячейки и фокус. */
  characterId?: string | null;
  /** КС заклинаний с листа. */
  spellDc?: number | null;
  /** Черты персонажа: их применяют в бою, а лежали они в другом разделе. */
  feats?: string[];
  /** Щит персонажа: поднят ли и чем его поднимать. */
  shield?: {
    raised: boolean;
    bonus: number;
    onToggle: (raised: boolean) => void;
  } | null;
  /** Укрытие персонажа: за ним ли он и сколько это даёт к КД. */
  cover?: {
    active: boolean;
    bonus: number;
    onToggle: (active: boolean) => void;
  } | null;
  /**
   * Ход боя со стола мастера. Есть — очередь, раунд и противники берутся
   * оттуда: за столом очередь одна, и ведёт её мастер. Нет — экран работает
   * как раньше, только на этом устройстве.
   */
  tableBattle?: BattleView | null;
}

const CONDITIONS = [
  { key: "Напуган 1", icon: Ghost },
  { key: "Замедлен", icon: Hourglass },
];

export function CombatView({
  initialState,
  weapons,
  transport = NullTransport,
  tableName = "Стол",
  onStateChange,
  sessionPanel,
  battleMap,
  tableBattle,
  characterId,
  spellDc,
  feats,
  shield,
  cover,
}: CombatViewProps) {
  const [state, dispatch] = useReducer(combatReducer, initialState);
  const [syncMode, setSyncMode] = useState<"table" | "local">("local");
  const [panelOpen, setPanelOpen] = useState(false);
  const [remote, setRemote] = useState<CombatState | null>(null);

  const self = state.order.find((c) => c.isSelf) ?? state.order[0];
  /*
   * Чей сейчас ход. Когда бой приходит со стола, очередь ведёт мастер — и
   * «мой ход» определяется его очередью, а не местным счётчиком. Раньше игрок
   * вёл свою очередь параллельно мастерской, и за столом их сверяли голосом.
   */
  const tableCurrent = tableBattle
    ? (tableBattle.order[tableBattle.turnIndex] ?? null)
    : null;
  const current = tableCurrent ?? state.order[state.turnIndex];
  const myTurn = tableBattle
    ? !!tableCurrent?.isSelf
    : current?.id === self?.id;
  // Обе модели по-разному называют сторону: у местного боя это `kind`, у
  // пришедшего со стола — `side`.
  const currentIsFoe = tableCurrent
    ? tableCurrent.side === "foe" || tableCurrent.side === "hazard"
    : state.order[state.turnIndex]?.kind === "foe";
  // Общий штраф серии — для подписи вверху. У конкретного оружия он свой:
  // ловким штраф меньше, поэтому у каждой кнопки удара считается отдельно.
  const map = multipleAttackPenalty(state.strikeCount);
  const mapFor = (weaponName: string) =>
    multipleAttackPenalty(state.strikeCount, weaponName);
  const target =
    (tableBattle?.order.find((c) => c.id === state.targetId) as
      | { id: string; name: string; ac?: number }
      | undefined) ??
    state.order.find((c) => c.id === state.targetId) ??
    state.order.find((c) => c.kind === "foe");

  // Подписка на состояние от мастера. В режиме "local" транспорт не трогаем.
  useEffect(() => {
    if (syncMode !== "table") return;
    return transport.subscribe((incoming) => setRemote(incoming));
  }, [syncMode, transport]);

  // Локальные изменения уходят на стол только в режиме "table".
  useEffect(() => {
    if (syncMode === "table") transport.publish(state);
  }, [state, syncMode, transport]);

  // Каждое изменение боя уходит в журнал, чтобы бой пережил закрытие экрана.
  useEffect(() => {
    onStateChange?.(state);
  }, [state, onStateChange]);

  const conflict = useMemo(
    () => (remote ? hasOrderConflict(state, remote) : false),
    [remote, state],
  );

  const roll = (weapon: CombatWeapon) => {
    const die = rollD20();
    const bonus = weapon.bonus - mapFor(weapon.name);
    const total = die + bonus;
    const tail = die === 20 ? " — крит!" : die === 1 ? " — провал" : "";
    dispatch({
      type: "strike",
      weapon: weapon.name,
      bonus,
      log: `${weapon.name} по ${target?.name ?? "цели"} → ${die} ${signed(
        bonus,
      )} = ${total}${tail}`,
    });
  };

  const peers = state.order.filter((c) => c.kind !== "foe");

  const ownCard = (
    <>
      {myTurn ? (
        <>
          {/* Хиты. Плотная строка вместо блока в половину экрана: главное на
              боевом экране — карта, и своя карточка не должна отъедать у неё
              треть ширины ростом. */}
          <section className="pb-3">
            <div className="mb-2 flex items-end justify-between">
              <div>
                <div className="t-caption" style={{ color: "var(--text-muted)" }}>
                  Ваши хиты
                </div>
                <div className="t-stat mt-0.5 text-[30px]">
                  {self.hp}
                  <span className="text-base" style={{ color: "var(--text-muted)" }}>
                    /{self.hpMax}
                  </span>
                </div>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: "damage", id: self.id, amount: 3 })
                  }
                  aria-label="Получить урон"
                  className="press flex h-11 w-11 items-center justify-center rounded-full"
                  style={{
                    background: "rgba(255,255,255,.1)",
                    color: "var(--color-accent-soft)",
                  }}
                >
                  <Minus className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: "heal", id: self.id, amount: 4 })
                  }
                  aria-label="Вылечиться"
                  className="press flex h-11 w-11 items-center justify-center rounded-full"
                  style={{
                    background: "rgba(255,255,255,.1)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full"
              style={{ background: "rgba(255,255,255,.13)" }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  background: "var(--color-primary)",
                  width: `${Math.round((self.hp / self.hpMax) * 100)}%`,
                }}
              />
            </div>
          </section>

          {/* Три действия PF2e */}
          <section className="pb-3">
            <div className="mb-2 flex items-baseline gap-2.5">
              <span className="t-rubric flex-1" style={{ color: "var(--text-muted)" }}>
                Действия
              </span>
              <span className="t-caption" style={{ color: "var(--text-muted)" }}>
                {3 - state.actionsSpent} из 3
              </span>
            </div>
            <div className="flex gap-2.5">
              {[1, 2, 3].map((n) => {
                const used = state.actionsSpent >= n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => dispatch({ type: "spendAction" })}
                    aria-label={`Действие ${n}`}
                    className="press flex h-11 flex-1 items-center justify-center rounded-2xl"
                    style={{
                      background: used
                        ? "rgba(255,255,255,.06)"
                        : "rgba(255,255,255,.14)",
                    }}
                  >
                    <span
                      className="block h-4 w-4 rotate-45 rounded"
                      style={{
                        background: used ? "rgba(255,255,255,.16)" : "var(--color-primary)",
                      }}
                    />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => dispatch({ type: "toggleReaction" })}
                className="press flex h-11 flex-1 flex-col items-center justify-center rounded-2xl"
                style={{
                  background: state.reactionSpent
                    ? "rgba(255,255,255,.06)"
                    : "rgba(255,255,255,.14)",
                }}
              >
                <CornerUpLeft
                  className="h-4 w-4"
                  style={{
                    color: state.reactionSpent
                      ? "rgba(255,255,255,.22)"
                      : "var(--color-accent)",
                  }}
                />
                <span
                  className="t-caption font-semibold"
                  style={{
                    color: state.reactionSpent
                      ? "rgba(255,255,255,.22)"
                      : "var(--color-accent)",
                  }}
                >
                  Реакция
                </span>
              </button>
            </div>
          </section>

          {/* Удары */}
          <section className="pb-3">
            <div className="mb-2.5 flex items-baseline gap-2.5">
              <span className="t-rubric flex-1" style={{ color: "var(--text-muted)" }}>
                Удар по цели
              </span>
              <span
                className="t-caption"
                style={{ color: map ? "var(--color-accent)" : "var(--text-muted)" }}
              >
                {map ? `штраф за серию −${map}` : "первая атака без штрафа"}
              </span>
            </div>

            {/* Цель выбирается щелчком по противнику в очереди или в
                составе — там она и так перед глазами. */}
            <p className="mb-2.5 t-caption" style={{ color: "var(--text-muted)" }}>
              {target
                ? `Цель: ${target.name}`
                : "Цель не выбрана — щёлкните по противнику в списке"}
            </p>

            <div className="flex flex-col gap-2.5">
              {weapons.map((w, i) => (
                <button
                  // Ключ по имени не годится: два кинжала в разных руках —
                  // законный случай, а React на одинаковых ключах путает строки.
                  key={`${w.name}-${i}`}
                  type="button"
                  onClick={() => roll(w)}
                  className="press flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left"
                  style={{ background: "rgba(255,255,255,.08)" }}
                >
                  {w.ranged ? (
                    <Crosshair
                      className="h-[18px] w-[18px]"
                      style={{ color: "var(--text-muted)" }}
                    />
                  ) : (
                    <Swords
                      className="h-[18px] w-[18px]"
                      style={{ color: "var(--color-accent)" }}
                    />
                  )}
                  <span className="flex-1">
                    <span className="block t-card-title">{w.name}</span>
                    <span
                      className="mt-0.5 block t-caption"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {w.damage}
                      {w.traits ? ` · ${w.traits}` : ""}
                    </span>
                  </span>
                  <span className="text-right">
                    <span
                      className="block t-stat-sm"
                      style={{ color: "var(--color-primary)" }}
                    >
                      {signed(w.bonus - mapFor(w.name))}
                    </span>
                    {/* Сколько нужно выбросить — только когда КД цели
                        известна: подсматривать чужие числа приложение не
                        даёт. */}
                    {target?.ac != null && (
                      <span
                        className="mt-0.5 block t-caption"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {neededRoll(w.bonus - mapFor(w.name), target.ac).text}
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* «Поднять щит» — самое частое одиночное действие защитника, а в
              бою его не было: щит поднимали на листе персонажа, уходя с
              боевого экрана. Бонус к КД действует до начала следующего хода,
              поэтому отметка сбрасывается сама в конце своего хода. */}
          {shield && (
            <section className="pb-3">
              <button
                type="button"
                aria-pressed={shield.raised}
                aria-label="Поднять щит"
                onClick={() => {
                  shield.onToggle(!shield.raised);
                  dispatch({
                    type: "note",
                    text: shield.raised ? "Щит опущен" : "Щит поднят",
                  });
                  if (!shield.raised) dispatch({ type: "spendAction" });
                }}
                className="press flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left"
                style={{
                  background: shield.raised
                    ? "color-mix(in srgb, var(--color-primary) 22%, transparent)"
                    : "rgba(255,255,255,.08)",
                }}
              >
                <ShieldIcon
                  className="h-[18px] w-[18px]"
                  style={{ color: shield.raised ? "var(--color-primary)" : "var(--text-muted)" }}
                />
                <span className="flex-1">
                  <span className="block t-card-title">
                    {shield.raised ? "Щит поднят" : "Поднять щит"}
                  </span>
                  <span className="block t-caption" style={{ color: "var(--text-muted)" }}>
                    {shield.raised
                      ? `+${shield.bonus} к КД до начала вашего следующего хода`
                      : "Одно действие"}
                  </span>
                </span>
              </button>
            </section>
          )}

          {/* «Укрыться» — второе действие защитника и единственное, ради
              которого носят башенный щит: с ним укрытие даёт +4 к КД вместо
              +2. Отметка живёт на листе, там же, где КД её и считает. */}
          {cover && (
            <section className="pb-3">
              <button
                type="button"
                aria-pressed={cover.active}
                aria-label="Укрыться"
                onClick={() => {
                  cover.onToggle(!cover.active);
                  dispatch({
                    type: "note",
                    text: cover.active ? "Вышел из укрытия" : "Укрылся",
                  });
                  if (!cover.active) dispatch({ type: "spendAction" });
                }}
                className="press flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left"
                style={{
                  background: cover.active
                    ? "color-mix(in srgb, var(--color-primary) 22%, transparent)"
                    : "rgba(255,255,255,.08)",
                }}
              >
                <span className="flex-1">
                  <span className="block t-card-title">
                    {cover.active ? "В укрытии" : "Укрыться"}
                  </span>
                  <span className="block t-caption" style={{ color: "var(--text-muted)" }}>
                    {cover.active
                      ? `+${cover.bonus} к КД, пока вы за укрытием`
                      : "Одно действие"}
                  </span>
                </span>
              </button>
            </section>
          )}

          {/* Заклинания: их на боевом экране не было вовсе, хотя половина
              партии — заклинатели. */}
          {characterId && (
            <CombatSpells
              characterId={characterId}
              spellDc={spellDc}
              onCast={(text) => dispatch({ type: "note", text })}
            />
          )}

          {/* Состояния */}
          <section className="pb-3">
            <div className="t-rubric mb-2.5" style={{ color: "var(--text-muted)" }}>
              Состояния
            </div>
            <div className="flex flex-wrap gap-2.5">
              {CONDITIONS.map(({ key, icon: Icon }) => {
                const on = self.conditions?.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "toggleCondition",
                        id: self.id,
                        condition: key,
                      })
                    }
                    aria-pressed={on}
                    className="press tap-target flex items-center gap-2 rounded-full px-4 t-caption font-semibold"
                    style={{
                      background: on
                        ? "color-mix(in srgb, var(--color-accent-strong) 45%, black)"
                        : "var(--bg-surface)",
                      color: on ? "var(--color-accent-soft)" : "var(--text-muted)",
                    }}
                  >
                    <Icon className="h-4 w-4" />
                    {key}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* Чужой ход: свои действия скрыты, остаётся только реакция */
        <section className="pb-[18px]">
          <div
            className="flex flex-col items-center gap-3 rounded-3xl px-[18px] py-5"
            style={{ background: "rgba(255,255,255,.08)" }}
          >
            <span
              className="flex h-[60px] w-[60px] items-center justify-center rounded-full"
              style={{
                background:
                  currentIsFoe
                    ? "color-mix(in srgb, var(--color-accent-strong) 28%, transparent)"
                    : "rgba(255,255,255,.14)",
                color: currentIsFoe ? "var(--color-accent-soft)" : "var(--text-secondary)",
              }}
            >
              <Skull className="h-[26px] w-[26px]" />
            </span>
            <p className="t-card-title text-center text-[18px]">
              Ходит {current?.name}
            </p>
            <p
              className="text-center t-body text-pretty"
              style={{ color: "var(--text-muted)" }}
            >
              {currentIsFoe
                ? "Ход противника. Держите реакцию наготове."
                : syncMode === "table"
                  ? "Ход союзника — очередь ведёт мастер."
                  : "Ход союзника. Вы двигаете очередь сами."}
            </p>
            <button
              type="button"
              onClick={() => dispatch({ type: "toggleReaction" })}
              className="press tap-target flex items-center gap-2 rounded-full px-5 t-body font-semibold"
              style={{
                background: state.reactionSpent
                  ? "rgba(255,255,255,.06)"
                  : "rgba(255,255,255,.14)",
                color: state.reactionSpent
                  ? "rgba(255,255,255,.35)"
                  : "var(--color-accent)",
              }}
            >
              <CornerUpLeft className="h-[17px] w-[17px]" />
              Реакция {state.reactionSpent ? "потрачена" : "готова"}
            </button>
          </div>
        </section>
      )}

      {/* Зелья и черты — вне ветки «мой ход»: сколько осталось зелий и что
          умеет персонаж, игрок смотрит и в чужой ход, готовя следующий. */}
      <CombatConsumables onUse={(text) => dispatch({ type: "note", text })} />

      {/* Свои черты: их применяют в бою, а читать их приходилось в
          справочнике развития — то есть в другом разделе. */}
      <CombatFeats feats={feats} />

      {/* Подсказка по действиям — то, чего на боевом экране не было вовсе */}
      <ActionHints />

      {/* Журнал. Последняя запись видна всегда, остальное разворачивается:
          в бою чаще нужен один прошлый бросок, а не история. */}
      <details className="rounded-[20px] px-[17px] py-2" style={{ background: "rgba(0,0,0,.18)" }}>
        <summary className="press tap-mini cursor-pointer list-none t-caption font-semibold" style={{ color: "var(--text-secondary)" }}>
          Журнал боя
          {state.log[0] ? (
            <span className="ml-2 font-normal" style={{ color: "var(--text-muted)" }}>
              {state.log[0].text}
            </span>
          ) : null}
        </summary>
        <ul>
          {state.log.slice(0, 6).map((l, i) => (
            <li
              key={l.id}
              className="py-2.5 t-body"
              style={{
                color: i === 0 ? "var(--text-primary)" : i < 3 ? "var(--text-secondary)" : "var(--text-muted)",
                borderTop: i === 0 ? "0" : "1px solid rgba(255,255,255,.08)",
              }}
            >
              {l.text}
            </li>
          ))}
        </ul>
      </details>

      <section className="pt-3 pb-5">
        <button
          type="button"
          onClick={() => dispatch({ type: "endTurn" })}
          className="press flex h-12 w-full items-center justify-center gap-2.5 rounded-full t-body font-bold text-white"
          style={{
            background: myTurn ? "var(--color-accent-strong)" : "rgba(255,255,255,.16)",
          }}
        >
          {myTurn ? (
            <>
              <Check className="h-5 w-5" />
              Завершить свой ход
            </>
          ) : (
            <>
              <ChevronRight className="h-5 w-5" />
              Дальше —{" "}
              {state.order[(state.turnIndex + 1) % state.order.length]?.name}
            </>
          )}
        </button>
      </section>
    </>
  );

  return (
    <div className="combat-surface min-h-screen">
      {/* Шапка: раунд и статус стола */}
      <header className="flex items-center gap-3 px-[18px] pb-3.5 pt-1">
        <div className="min-w-0 flex-1">
          <h1 className="t-card-title text-[18px]">{tableName}</h1>
          <p className="t-caption mt-0.5" style={{ color: "var(--text-muted)" }}>
            Раунд {tableBattle?.round ?? state.round} · ходит {current?.name}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          className="press tap-target flex shrink-0 items-center gap-2 rounded-full px-3.5 t-caption font-semibold"
          style={{
            background:
              syncMode === "table"
                ? "color-mix(in srgb, var(--color-primary) 20%, transparent)"
                : "rgba(255,255,255,.1)",
            color: syncMode === "table" ? "var(--text-secondary)" : "var(--text-muted)",
          }}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{
              background: syncMode === "table" ? "var(--color-primary)" : "var(--text-muted)",
            }}
          />
          {syncMode === "table" ? "Стол" : "Локально"}
          <RotateCw className="h-[15px] w-[15px]" />
        </button>
      </header>

      {/* Панель синхронизации */}
      {panelOpen ? (
        <section className="pb-4">
          <div
            className="rounded-[22px] p-4"
            style={{ background: "rgba(0,0,0,.2)" }}
          >
            <div className="mb-3 flex items-center gap-2.5">
              <Radio
                className="h-[19px] w-[19px]"
                style={{ color: "var(--text-muted)" }}
              />
              <div className="flex-1">
                <div className="t-card-title">{tableName}</div>
                <p className="t-caption mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {syncMode === "table"
                    ? "Очередь ведёт мастер — ваши отметки видит вся группа"
                    : "Очередь только на этом устройстве"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label="Закрыть"
                className="press flex h-9 w-9 items-center justify-center rounded-full"
                style={{ background: "rgba(255,255,255,.12)" }}
              >
                <X className="h-[17px] w-[17px]" style={{ color: "var(--text-secondary)" }} />
              </button>
            </div>

            <div className="mb-3.5 flex gap-2">
              {(
                [
                  ["table", "Очередь от мастера", Users],
                  ["local", "Только у меня", Smartphone],
                ] as const
              ).map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSyncMode(mode)}
                  className="press tap-target flex flex-1 items-center justify-center gap-2 rounded-full t-caption font-semibold"
                  style={{
                    background:
                      syncMode === mode ? "var(--color-primary)" : "rgba(255,255,255,.1)",
                    color: syncMode === mode ? "var(--text-inverse)" : "var(--text-secondary)",
                  }}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            {sessionPanel}

            <div className="t-rubric mb-2.5" style={{ color: "var(--text-muted)" }}>
              За столом сейчас
            </div>
            <ul className="flex flex-col gap-2.5">
              {peers.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span
                    className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full t-body font-bold"
                    style={{
                      background: p.offline
                        ? "rgba(255,255,255,.08)"
                        : "color-mix(in srgb, var(--color-primary) 22%, transparent)",
                      color: p.offline ? "var(--text-muted)" : "var(--text-secondary)",
                    }}
                  >
                    {p.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate t-body font-semibold">
                      {p.name}
                      {p.isSelf ? " — вы" : ""}
                    </span>
                  </span>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 t-caption font-semibold"
                    style={{
                      background: p.offline
                        ? "rgba(255,255,255,.07)"
                        : "color-mix(in srgb, var(--color-primary) 18%, transparent)",
                      color: p.offline ? "var(--text-muted)" : "var(--text-muted)",
                    }}
                  >
                    {p.offline ? "оффлайн" : "онлайн"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Конфликт: мастер — источник истины, но подмена только по подтверждению */}
      {conflict && remote && !panelOpen ? (
        <div className="px-[18px] pb-3.5">
          <div
            className="flex items-center gap-3 rounded-[18px] px-4 py-3"
            style={{ background: "color-mix(in srgb, var(--color-accent-strong) 24%, transparent)" }}
          >
            <RefreshCw
              className="h-[18px] w-[18px] shrink-0"
              style={{ color: "var(--color-accent-soft)" }}
            />
            <p className="flex-1 t-caption" style={{ color: "var(--color-accent-soft)" }}>
              Мастер изменил очередь
            </p>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: "adopt", state: remote });
                setRemote(null);
              }}
              className="press shrink-0 t-caption font-semibold text-white"
            >
              Принять
            </button>
          </div>
        </div>
      ) : null}

      {/*
       * Общий каркас боя — тот же, что у мастера: очередь хода слева, карта в
       * середине, своя карточка справа. Раньше здесь была одна колонка,
       * растянутая на всю ширину монитора: ни карты, ни противников, ни
       * очереди хода — только ты сам, ровно как на телефоне. На узком экране
       * каркас складывается в столбец и своя карточка снова идёт первой.
       */}
      <div className="px-[18px] pb-4">
        <BattleStage
          view={tableBattle ?? battleFromSession(state, tableName)}
          map={
            battleMap ?? (
              <div className="p-8 text-center t-body" style={{ color: "var(--text-muted)" }}>
                Карта появится, когда мастер откроет её на столе.
              </div>
            )
          }
          // Выбор в очереди или в составе — это выбор цели: по ней и бьют.
          // Отдельный ряд кнопок с противниками стал не нужен.
          onSelect={(id) => dispatch({ type: "setTarget", id })}
          selectedId={state.targetId}
          side={<div className="space-y-4">{ownCard}</div>}
        />
      </div>
    </div>
  );
}
