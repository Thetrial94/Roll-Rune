"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Sparkles,
  Sun,
  Flame,
  Undo2,
  Plus,
  X,
  BookMarked,
  RotateCcw,
  Save,
  Wand2,
  ScrollText,
} from "lucide-react";
import { useActiveCharacter } from "@/components/character-provider";
import {
  type MagicState,
  loadMagicState,
  saveMagicState,
  dailyPreparations,
  initMagicState,
  reconcileToLevel,
  classProfile,
} from "@/lib/magic-store";
import {
  TRADITION_LABEL,
  spellDc,
  spellAttack,
  autoHeightenRank,
  slotsUsed,
  slotsTotal,
  prepareSpell,
  clearSlot,
  castPreparedSlot,
  uncastPreparedSlot,
  castSpontaneous,
  uncastSpontaneous,
  castFocus,
  refocus,
  templateFromSlots,
  applyTemplate,
  castFromStaff,
  rechargeStaff,
  castFromWand,
  dailyResetWand,
  highestSlotRank,
  type CastingType,
  type DayTemplate,
  type StaffState,
  type Tradition,
  type WandState,
} from "@/lib/spellcasting";
import { traditionFromChoices } from "@/lib/class-choices";
import {
  magicSourcesFromInventory,
  reconcileStaves,
  reconcileWands,
  consumables,
  sourceSpellLabel,
  SOURCE_LABEL,
  SOURCE_HINT,
  type MagicSource,
} from "@/lib/magic-items";
import type { InventoryItem } from "@/lib/models";
import { InnateSpellsPanel } from "@/components/innate-spells-panel";
import { dailyResetInnateState, loadInnate, saveInnate, syncInnate } from "@/lib/innate-store";
import {
  SPELLS,
  findSpell,
  spellsByTraditionAndRank,
  type Spell,
} from "@/lib/magic-spells";

const CASTING_LABEL: Record<CastingType, string> = {
  prepared: "Подготовка",
  spontaneous: "Спонтанное",
  focus: "Фокус",
  innate: "Врождённое",
  item: "Предмет",
};

const rankLabel = (r: number) => (r === 0 ? "Кантрипы" : `${r} круг`);

function abilityMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

interface PickerCtx {
  title: string;
  spells: Spell[];
  onPick: (spellId: string) => void;
}

export default function MagicPage() {
  const { activeCharacter } = useActiveCharacter();
  const [charData, setCharData] = useState<Record<string, number> | null>(null);
  const [state, setState] = useState<MagicState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [cls, setCls] = useState<string | null>(null);
  const [lvl, setLvl] = useState<number | null>(null);
  const [picker, setPicker] = useState<PickerCtx | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  // Традицию у чародея задаёт кровь: ангельский творит сакральные заклинания,
  // а не мистические. Держим её отдельно от класса и передаём в состояние.
  // Классовые выборы нужны не только ради традиции: доктрина жреца задаёт,
  // на каких уровнях растёт его заклинательство.
  const [classChoices, setClassChoices] = useState<Record<
    string,
    string
  > | null>(null);
  const [choiceTradition, setChoiceTradition] = useState<
    Tradition | undefined
  >(undefined);
  // Черты нужны врождённым заклинаниям. Берутся из полного листа, а не из
  // краткой записи активного персонажа: в ней черт нет, и добавлять их туда
  // значило бы чинить старые сохранённые записи у всех игроков сразу.
  const [feats, setFeats] = useState<string[] | undefined>(undefined);

  // Источники заклинаний лежат в общем инвентаре, поэтому читаем его целиком.
  useEffect(() => {
    fetch("/api/inventory")
      .then((r) => r.json())
      .then((data) => setInventory(Array.isArray(data) ? data : []))
      .catch(() => setInventory([]));
  }, []);

  // Полный лист персонажа — ради характеристики (для КС) и точных класса/уровня.
  useEffect(() => {
    if (!activeCharacter) return;
    const params = `?characterId=${encodeURIComponent(activeCharacter.id)}`;
    fetch(`/api/character${params}`)
      // Отказ сервера — это «персонажа нет», а не битые данные в состоянии:
      // иначе экран падает на первом же обращении к полям.
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setCls(data.characterClass ?? activeCharacter.characterClass);
          setLvl(data.level ?? activeCharacter.level);
          setChoiceTradition(traditionFromChoices(data.classChoices));
          setClassChoices(data.classChoices ?? null);
          setFeats(Array.isArray(data.feats) ? data.feats : []);
          setCharData(data);
        } else {
          setCls(activeCharacter.characterClass);
          setLvl(activeCharacter.level);
          setFeats([]);
        }
      })
      .catch(() => {
        setCls(activeCharacter.characterClass);
        setLvl(activeCharacter.level);
        setFeats([]);
      });
  }, [activeCharacter]);

  // Инициализация / загрузка состояния магии.
  //
  // Читаем localStorage только после монтирования: на сервере при статическом
  // экспорте его нет, и чтение во время рендера разошлось бы с разметкой.
  // Правило про setState в эффекте здесь неприменимо — это разовая загрузка из
  // внешнего хранилища, а не синхронизация двух состояний React.
  useEffect(() => {
    if (!activeCharacter) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHydrated(true);
      return;
    }
    if (cls === null || lvl === null) return;
    const existing = loadMagicState(activeCharacter.id);
    const st = existing
      ? reconcileToLevel(existing, cls, lvl, choiceTradition, classChoices)
      : initMagicState(
          activeCharacter.id,
          cls,
          lvl,
          choiceTradition,
          classChoices,
        );
    setState(st);
    setHydrated(true);
  }, [activeCharacter, cls, lvl, choiceTradition, classChoices]);

  // Персистентность.
  useEffect(() => {
    if (hydrated && state) saveMagicState(state);
  }, [state, hydrated]);

  const sources = useMemo(
    () => magicSourcesFromInventory(inventory),
    [inventory],
  );

  // Состояние посохов и жезлов выводится из сохранённого и текущего инвентаря,
  // поэтому синхронизировать его отдельным эффектом не нужно.
  const staves = useMemo(
    () => reconcileStaves(state?.staves ?? [], sources),
    [state?.staves, sources],
  );
  const wands = useMemo(
    () => reconcileWands(state?.wands ?? [], sources),
    [state?.wands, sources],
  );
  const oneShots = useMemo(() => consumables(sources), [sources]);

  const keyMod = useMemo(() => {
    if (!state || charData === null) return null;
    const v = charData[state.entry.ability];
    return typeof v === "number" ? abilityMod(v) : null;
  }, [state, charData]);

  if (!activeCharacter) {
    return (
      <EmptyState
        title="Нет активного персонажа"
        body="Выберите персонажа, чтобы управлять его заклинаниями."
        href="/characters"
        cta="К персонажам"
      />
    );
  }

  if (hydrated && !state) {
    // Класс без заклинаний — ещё не персонаж без магии: врождённые заклинания
    // дают расовые черты, и воин с «Ангельской магией» должен видеть их здесь,
    // а не только в тексте черты.
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6">
        <InnateSpellsPanel characterId={activeCharacter.id} feats={feats} />
        <EmptyState
          title="Класс без заклинаний"
          body={`${activeCharacter.name} (${activeCharacter.characterClass}) по умолчанию не владеет заклинаниями. Магию используют волшебник, жрец, друид, чародей, бард и другие заклинатели.`}
          href="/character"
          cta="К листу персонажа"
          extra={
            <p className="mt-4 t-caption text-muted-foreground">
              Ритуалы — другое дело: их ведут по навыку, а не по классу.{" "}
              <Link href="/rituals" className="underline underline-offset-2 transition-colors hover:text-accent">
                Посмотреть ритуалы
              </Link>
            </p>
          }
        />
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen px-4 py-6 text-muted-foreground">
        Загрузка…
      </div>
    );
  }

  const { entry } = state;
  const dc =
    keyMod !== null ? spellDc(lvl ?? 1, keyMod, entry.proficiency) : null;
  const atk =
    keyMod !== null ? spellAttack(lvl ?? 1, keyMod, entry.proficiency) : null;
  const cantripRank = autoHeightenRank(lvl ?? 1);
  // Ничего ещё не взято: ни кантрипов, ни ячеек, ни фокуса, ни предметов.
  const nothingYet =
    !classProfile(activeCharacter.characterClass ?? "")?.fullCaster &&
    state.cantrips.length === 0 &&
    state.prepared.length === 0 &&
    state.spont.length === 0 &&
    state.focusSpells.length === 0 &&
    state.focus.max === 0 &&
    sources.length === 0;

  /* --- действия --- */

  function dailyPrep() {
    // Врождённые заклинания лежат в своём хранилище (их даёт народ, а не
    // класс), но подготовка у них общая с ячейками — иначе игрок нажимал бы
    // две кнопки за одно утро.
    const innate = loadInnate(activeCharacter!.id);
    if (innate) saveInnate(dailyResetInnateState(innate));
    else syncInnate(activeCharacter!.id, feats);
    setState((s) => {
      if (!s) return s;
      // Посох заряжается по высшему доступному кругу заклинателя.
      const topRank = highestSlotRank(s.entry);
      return {
        // Ячейки и фокус — общей функцией с ночным отдыхом на листе, чтобы
        // два экрана не разошлись в том, что считается подготовкой.
        ...dailyPreparations(s),
        staves: reconcileStaves(s.staves ?? [], sources).map((staff) =>
          rechargeStaff({ ...staff, maxCharges: topRank }, topRank),
        ),
        wands: reconcileWands(s.wands ?? [], sources).map(dailyResetWand),
      };
    });
  }

  /** Каст с посоха: тратит заряды, равные кругу заклинания. */
  function spendStaff(id: string, rank: number) {
    setState((s) => {
      if (!s) return s;
      const list = reconcileStaves(s.staves ?? [], sources);
      return {
        ...s,
        staves: list.map((staff) =>
          staff.id === id ? castFromStaff(staff, rank).staff : staff,
        ),
      };
    });
  }

  /** Возврат заряда посоха — на случай промаха рукой. */
  function refillStaff(id: string, rank: number) {
    setState((s) => {
      if (!s) return s;
      const list = reconcileStaves(s.staves ?? [], sources);
      return {
        ...s,
        staves: list.map((staff) =>
          staff.id === id
            ? {
                ...staff,
                charges: Math.min(staff.maxCharges, staff.charges + rank),
              }
            : staff,
        ),
      };
    });
  }

  function useWand(id: string, used: boolean) {
    setState((s) => {
      if (!s) return s;
      const list = reconcileWands(s.wands ?? [], sources);
      return {
        ...s,
        wands: list.map((wand) =>
          wand.id !== id
            ? wand
            : used
              ? castFromWand(wand).wand
              : dailyResetWand(wand),
        ),
      };
    });
  }

  /** Свиток или талисман списывается из инвентаря: одна штука за применение. */
  async function useConsumable(source: MagicSource) {
    const item = inventory.find((i) => i.id === source.id);
    if (!item) return;
    const left = item.quantity - 1;
    setInventory((prev) =>
      left > 0
        ? prev.map((i) => (i.id === item.id ? { ...i, quantity: left } : i))
        : prev.filter((i) => i.id !== item.id),
    );
    try {
      if (left > 0) {
        const { id, updatedAt, ...rest } = { ...item, quantity: left };
        void updatedAt;
        await fetch("/api/inventory", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, ...rest }),
        });
      } else {
        await fetch(`/api/inventory?id=${encodeURIComponent(item.id)}`, {
          method: "DELETE",
        });
      }
      window.dispatchEvent(new Event("equipment-changed"));
    } catch {
      setInventory((prev) =>
        prev.some((i) => i.id === item.id)
          ? prev.map((i) => (i.id === item.id ? item : i))
          : [...prev, item],
      );
    }
  }

  function openPicker(
    title: string,
    spells: Spell[],
    onPick: (id: string) => void,
  ) {
    setPicker({ title, spells, onPick });
  }

  const spellsOfTradition = (rank: number) =>
    spellsByTraditionAndRank(entry.tradition, rank);

  return (
    <div className="min-h-screen">
      <header className="px-4 pb-3 pt-2">
        <h1 className="t-screen-title flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          Магия
        </h1>
        <p className="t-caption mt-1 text-muted-foreground">
          {activeCharacter.name} · традиция {TRADITION_LABEL[entry.tradition]} ·{" "}
          {CASTING_LABEL[entry.castingType]}
        </p>
      </header>

      {/* Сводка */}
      <section className="px-4 pb-3">
        {/* Класс, у которого заклинательства по умолчанию нет (следопыт,
            монах), всё равно попадает сюда: черта вроде «Заклинателя природы»
            его открывает, и тогда машинерия должна быть готова. Но пока брать
            нечего, «КС заклинаний 20» — обещание на пустом месте, и об этом
            надо сказать прямо. */}
        {nothingYet && (
          <p className="mb-2.5 rounded-xl bg-muted px-3 py-2 t-caption text-muted-foreground">
            У класса «{activeCharacter.characterClass}» заклинаний по умолчанию
            нет: их открывают черты. Числа ниже — то, каким будет
            заклинательство, когда такая черта появится.
          </p>
        )}
        <div className="grid grid-cols-3 gap-2.5">
          <StatTile
            label="КС заклинаний"
            value={dc !== null ? String(dc) : "—"}
          />
          <StatTile
            label="Атака закл."
            value={atk !== null ? (atk >= 0 ? `+${atk}` : String(atk)) : "—"}
          />
          <StatTile label="Кантрипы, круг" value={String(cantripRank)} />
        </div>

        <div className="mt-3 flex gap-2.5">
          <button
            type="button"
            onClick={dailyPrep}
            className="tap-target flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 t-body font-semibold text-primary-foreground"
          >
            <Sun className="h-5 w-5" />
            Ежедневная подготовка
          </button>
          {/* Ритуалы живут отдельно: ячеек они не тратят и от традиции не
              зависят, поэтому в подготовку им нельзя, а ссылка нужна. */}
          <Link
            href="/rituals"
            className="tap-target flex items-center justify-center gap-2 rounded-full border border-border px-4 t-body font-semibold"
          >
            <ScrollText className="h-5 w-5" />
            Ритуалы
          </Link>
        </div>
      </section>

      {/* Кантрипы */}
      <SectionCard
        icon={<Sparkles className="h-5 w-5 text-primary" />}
        title="Кантрипы"
      >
        <p className="mb-2 t-caption text-muted-foreground">
          Творятся без затрат ячеек, на {cantripRank} круге.
        </p>
        <ChipList
          ids={state.cantrips}
          onRemove={(id) =>
            setState((s) =>
              s ? { ...s, cantrips: s.cantrips.filter((c) => c !== id) } : s,
            )
          }
        />
        <AddButton
          label="Добавить кантрип"
          onClick={() =>
            openPicker("Кантрипы", spellsOfTradition(0), (id) =>
              setState((s) =>
                s && !s.cantrips.includes(id)
                  ? { ...s, cantrips: [...s.cantrips, id] }
                  : s,
              ),
            )
          }
        />
      </SectionCard>

      {/* Подготовленные */}
      {entry.castingType === "prepared" ? (
        <PreparedPanel
          state={state}
          spellsForRank={(rank) => spellsOfTradition(rank)}
          onPrepare={(rank, index, spellId) =>
            setState((s) =>
              s
                ? {
                    ...s,
                    prepared: prepareSpell(s.prepared, rank, index, spellId),
                  }
                : s,
            )
          }
          onClear={(rank, index) =>
            setState((s) =>
              s ? { ...s, prepared: clearSlot(s.prepared, rank, index) } : s,
            )
          }
          onCast={(rank, index) =>
            setState((s) =>
              s
                ? { ...s, prepared: castPreparedSlot(s.prepared, rank, index) }
                : s,
            )
          }
          onUncast={(rank, index) =>
            setState((s) =>
              s
                ? {
                    ...s,
                    prepared: uncastPreparedSlot(s.prepared, rank, index),
                  }
                : s,
            )
          }
          onSaveTemplate={(name) =>
            setState((s) =>
              s
                ? {
                    ...s,
                    templates: [
                      ...(s.templates ?? []).filter((t) => t.name !== name),
                      templateFromSlots(name, s.prepared),
                    ],
                  }
                : s,
            )
          }
          onApplyTemplate={(t) =>
            setState((s) =>
              s ? { ...s, prepared: applyTemplate(s.prepared, t) } : s,
            )
          }
          openPicker={openPicker}
        />
      ) : null}

      {/* Спонтанные */}
      {entry.castingType === "spontaneous" ? (
        <SpontaneousPanel
          state={state}
          onCast={(rank) =>
            setState((s) =>
              s ? { ...s, spont: castSpontaneous(s.spont, rank) } : s,
            )
          }
          onUncast={(rank) =>
            setState((s) =>
              s ? { ...s, spont: uncastSpontaneous(s.spont, rank) } : s,
            )
          }
          onAddKnown={(id, rank) =>
            setState((s) =>
              s && !s.repertoire.some((r) => r.spellId === id)
                ? {
                    ...s,
                    repertoire: [
                      ...s.repertoire,
                      {
                        entryId: s.entry.id,
                        spellId: id,
                        rank,
                        isSignature: false,
                      },
                    ],
                  }
                : s,
            )
          }
          onRemoveKnown={(id) =>
            setState((s) =>
              s
                ? {
                    ...s,
                    repertoire: s.repertoire.filter((r) => r.spellId !== id),
                  }
                : s,
            )
          }
          openPicker={openPicker}
        />
      ) : null}

      {/* Фокус */}
      <FocusPanel
        state={state}
        onCast={() =>
          setState((s) => (s ? { ...s, focus: castFocus(s.focus) } : s))
        }
        onRefocus={() =>
          setState((s) => (s ? { ...s, focus: refocus(s.focus) } : s))
        }
        onAdd={(id) =>
          setState((s) =>
            s && !s.focusSpells.includes(id)
              ? { ...s, focusSpells: [...s.focusSpells, id] }
              : s,
          )
        }
        onRemove={(id) =>
          setState((s) =>
            s
              ? { ...s, focusSpells: s.focusSpells.filter((f) => f !== id) }
              : s,
          )
        }
        openPicker={openPicker}
      />

      {/* Врождённые: их дают черты, а не класс */}
      <InnateSpellsPanel characterId={activeCharacter.id} feats={feats} />

      {/* Источники-предметы */}
      <ItemSourcesPanel
        staves={staves}
        wands={wands}
        oneShots={oneShots}
        sources={sources}
        onStaffCast={spendStaff}
        onStaffRefill={refillStaff}
        onWand={useWand}
        onConsume={useConsumable}
      />

      {picker ? (
        <SpellPicker ctx={picker} onClose={() => setPicker(null)} />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Панели                                                              */
/* ------------------------------------------------------------------ */

function PreparedPanel({
  state,
  spellsForRank,
  onPrepare,
  onClear,
  onCast,
  onUncast,
  onSaveTemplate,
  onApplyTemplate,
  openPicker,
}: {
  state: MagicState;
  spellsForRank: (rank: number) => Spell[];
  onPrepare: (rank: number, index: number, spellId: string) => void;
  onClear: (rank: number, index: number) => void;
  onCast: (rank: number, index: number) => void;
  onUncast: (rank: number, index: number) => void;
  onSaveTemplate: (name: string) => void;
  onApplyTemplate: (t: DayTemplate) => void;
  openPicker: (
    title: string,
    spells: Spell[],
    onPick: (id: string) => void,
  ) => void;
}) {
  const ranks = Object.keys(state.entry.slotsPerRank)
    .map(Number)
    .filter((r) => state.entry.slotsPerRank[r] > 0)
    .sort((a, b) => a - b);

  return (
    <SectionCard
      icon={<BookMarked className="h-5 w-5 text-primary" />}
      title="Подготовленные ячейки"
      right={
        <div className="flex gap-1.5">
          <IconChip
            label="Сохранить набор"
            onClick={() => {
              const name = `Набор ${(state.templates?.length ?? 0) + 1}`;
              onSaveTemplate(name);
            }}
            icon={<Save className="h-4 w-4" />}
          />
        </div>
      }
    >
      {(state.templates ?? []).length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(state.templates ?? []).map((t) => (
            <button
              key={t.name}
              type="button"
              onClick={() => onApplyTemplate(t)}
              className="rounded-full border border-border bg-muted px-3 py-1 t-caption font-semibold"
            >
              {t.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="space-y-3">
        {ranks.map((rank) => {
          const slots = Array.from(
            { length: state.entry.slotsPerRank[rank] },
            (_, i) => i,
          );
          return (
            <div key={rank}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="t-rubric text-muted-foreground">
                  {rankLabel(rank)}
                </span>
                <span className="t-caption text-muted-foreground">
                  {slotsUsed(state.prepared, rank)}/
                  {slotsTotal(state.prepared, rank)} потрачено
                </span>
              </div>
              <div className="space-y-1.5">
                {slots.map((index) => {
                  const slot = state.prepared.find(
                    (s) => s.rank === rank && s.index === index,
                  );
                  const spell = slot?.spellId ? findSpell(slot.spellId) : null;
                  return (
                    <div
                      key={index}
                      className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2"
                    >
                      {spell ? (
                        <>
                          <span
                            className={`flex-1 t-body ${
                              slot?.expended ? "line-through opacity-50" : ""
                            }`}
                          >
                            {spell.name}
                          </span>
                          {slot?.expended ? (
                            <button
                              type="button"
                              aria-label="Вернуть"
                              onClick={() => onUncast(rank, index)}
                              className="tap-mini rounded-full bg-black/5 px-2 py-1 t-caption font-semibold"
                            >
                              <Undo2 className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onCast(rank, index)}
                              className="tap-mini rounded-full bg-primary px-3 py-1 t-caption font-semibold text-primary-foreground"
                            >
                              Скастовать
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label="Очистить"
                            onClick={() => onClear(rank, index)}
                            className="tap-mini rounded-full bg-black/5 p-1.5"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            openPicker(
                              `${rankLabel(rank)} — подготовка`,
                              spellsForRank(rank),
                              (id) => onPrepare(rank, index, id),
                            )
                          }
                          className="flex flex-1 items-center gap-2 t-body text-muted-foreground"
                        >
                          <Plus className="h-4 w-4" />
                          Подготовить
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

function SpontaneousPanel({
  state,
  onCast,
  onUncast,
  onAddKnown,
  onRemoveKnown,
  openPicker,
}: {
  state: MagicState;
  onCast: (rank: number) => void;
  onUncast: (rank: number) => void;
  onAddKnown: (id: string, rank: number) => void;
  onRemoveKnown: (id: string) => void;
  openPicker: (
    title: string,
    spells: Spell[],
    onPick: (id: string) => void,
  ) => void;
}) {
  const pools = [...state.spont].sort((a, b) => a.rank - b.rank);
  return (
    <>
      <SectionCard
        icon={<Sparkles className="h-5 w-5 text-primary" />}
        title="Ячейки заклинаний"
      >
        <div className="space-y-2">
          {pools.map((p) => (
            <div
              key={p.rank}
              className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2"
            >
              <span className="t-rubric flex-1 text-muted-foreground">
                {rankLabel(p.rank)}
              </span>
              <span className="t-body font-semibold">
                {p.total - p.used}/{p.total}
              </span>
              <button
                type="button"
                aria-label="Вернуть"
                onClick={() => onUncast(p.rank)}
                disabled={p.used === 0}
                className="tap-mini rounded-full bg-black/5 p-1.5 disabled:opacity-30"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onCast(p.rank)}
                disabled={p.used >= p.total}
                className="tap-mini rounded-full bg-primary px-3 py-1 t-caption font-semibold text-primary-foreground disabled:opacity-30"
              >
                Скастовать
              </button>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        icon={<BookMarked className="h-5 w-5 text-primary" />}
        title="Репертуар"
      >
        <ChipList
          ids={state.repertoire.map((r) => r.spellId)}
          onRemove={onRemoveKnown}
        />
        <AddButton
          label="Добавить известное заклинание"
          onClick={() =>
            openPicker("Репертуар", allSpellsOfTradition(state), (id) => {
              const sp = findSpell(id);
              if (sp) onAddKnown(id, sp.rank);
            })
          }
        />
      </SectionCard>
    </>
  );
}

function allSpellsOfTradition(state: MagicState): Spell[] {
  return SPELLS.filter(
    (s) => s.traditions.includes(state.entry.tradition) && s.kind !== "focus",
  );
}

function FocusPanel({
  state,
  onCast,
  onRefocus,
  onAdd,
  onRemove,
  openPicker,
}: {
  state: MagicState;
  onCast: () => void;
  onRefocus: () => void;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  openPicker: (
    title: string,
    spells: Spell[],
    onPick: (id: string) => void,
  ) => void;
}) {
  const focusSpells = SPELLS.filter(
    (s) => s.kind === "focus" && s.traditions.includes(state.entry.tradition),
  );
  return (
    <SectionCard
      icon={<Flame className="h-5 w-5 text-primary" />}
      title="Фокус"
    >
      <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
        <span className="flex-1 t-body">
          Очки фокуса:{" "}
          <span className="font-bold">
            {state.focus.current}/{state.focus.max}
          </span>
        </span>
        <button
          type="button"
          aria-label="Фокусировка"
          title="Занятие «Фокусировка»: 10 минут, восстанавливает 1 очко фокуса"
          onClick={onRefocus}
          disabled={state.focus.current >= state.focus.max}
          className="tap-mini flex items-center gap-1 rounded-full bg-black/5 px-3 py-1 t-caption font-semibold disabled:opacity-30"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Фокусировка
        </button>
        <button
          type="button"
          onClick={onCast}
          disabled={state.focus.current <= 0}
          className="tap-mini rounded-full bg-primary px-3 py-1 t-caption font-semibold text-primary-foreground disabled:opacity-30"
        >
          Потратить
        </button>
      </div>
      {/* Длительность занятия — из книги: «You spend 10 minutes performing
          deeds to restore your magical connection. This restores 1 Focus Point
          to your focus pool». Раньше кнопка молча прибавляла очко, и за столом
          было непонятно, сколько времени это заняло. Предел в три очка
          приложение уже держит. */}
      <p className="mb-3 t-caption text-muted-foreground" data-testid="refocus-note">
        Фокусировка — занятие на 10 минут в режиме исследования: восстанавливает
        одно очко фокуса. Больше трёх очков в запасе не бывает.
      </p>

      <ChipList ids={state.focusSpells} onRemove={onRemove} />
      <AddButton
        label="Добавить фокус-заклинание"
        onClick={() =>
          openPicker("Фокус-заклинания", focusSpells, (id) => onAdd(id))
        }
      />
    </SectionCard>
  );
}

function ItemSourcesPanel({
  staves,
  wands,
  oneShots,
  sources,
  onStaffCast,
  onStaffRefill,
  onWand,
  onConsume,
}: {
  staves: StaffState[];
  wands: WandState[];
  oneShots: MagicSource[];
  sources: MagicSource[];
  onStaffCast: (id: string, rank: number) => void;
  onStaffRefill: (id: string, rank: number) => void;
  onWand: (id: string, used: boolean) => void;
  onConsume: (source: MagicSource) => void;
}) {
  const sourceById = (id: string) => sources.find((s) => s.id === id);
  const empty =
    staves.length === 0 && wands.length === 0 && oneShots.length === 0;

  return (
    <SectionCard
      icon={<Wand2 className="h-5 w-5 text-primary" />}
      title="Источники-предметы"
    >
      {empty ? (
        <p className="t-caption text-muted-foreground">
          Посохи, жезлы, свитки и талисманы берутся из инвентаря. Назовите
          предмет так, чтобы название начиналось с вида («Свиток», «Жезл»,
          «Посох», «Талисман») и содержало заклинание — например, «Свиток
          Огненный шар».
        </p>
      ) : null}

      {staves.map((staff) => {
        const source = sourceById(staff.id);
        const rank = source?.rank ?? 1;
        return (
          <div
            key={staff.id}
            className="mb-2 rounded-xl bg-muted/50 px-3 py-2.5"
            data-testid="magic-source"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex-1 t-body">
                {staff.name}{" "}
                <span
                  className="font-bold"
                  data-testid={`staff-charges-${staff.id}`}
                >
                  {staff.charges}/{staff.maxCharges}
                </span>{" "}
                <span className="t-caption text-muted-foreground">зарядов</span>
              </span>
              <button
                type="button"
                aria-label={`Вернуть заряд: ${staff.name}`}
                onClick={() => onStaffRefill(staff.id, rank)}
                disabled={staff.charges >= staff.maxCharges}
                className="tap-mini flex items-center gap-1 rounded-full bg-black/5 px-3 py-1 t-caption font-semibold disabled:opacity-30"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Вернуть
              </button>
              <button
                type="button"
                aria-label={`Скастовать с посоха: ${staff.name}`}
                onClick={() => onStaffCast(staff.id, rank)}
                disabled={staff.charges < rank}
                className="tap-mini rounded-full bg-primary px-3 py-1 t-caption font-semibold text-primary-foreground disabled:opacity-30"
              >
                Потратить {rank}
              </button>
            </div>
            <p className="mt-1 t-caption text-muted-foreground">
              {source ? sourceSpellLabel(source) : "—"} · {SOURCE_HINT.staff}
            </p>
          </div>
        );
      })}

      {wands.map((wand) => {
        const source = sourceById(wand.id);
        return (
          <div
            key={wand.id}
            className="mb-2 rounded-xl bg-muted/50 px-3 py-2.5"
            data-testid="magic-source"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex-1 t-body">
                {wand.name}{" "}
                <span
                  className="t-caption text-muted-foreground"
                  data-testid={`wand-state-${wand.id}`}
                >
                  {wand.spellRank} круг ·{" "}
                  {wand.usedToday ? "уже использован" : "готов"}
                </span>
              </span>
              {wand.usedToday ? (
                <button
                  type="button"
                  aria-label={`Вернуть жезл: ${wand.name}`}
                  onClick={() => onWand(wand.id, false)}
                  className="tap-mini flex items-center gap-1 rounded-full bg-black/5 px-3 py-1 t-caption font-semibold"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Вернуть
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Использовать жезл: ${wand.name}`}
                  onClick={() => onWand(wand.id, true)}
                  className="tap-mini rounded-full bg-primary px-3 py-1 t-caption font-semibold text-primary-foreground"
                >
                  Использовать
                </button>
              )}
            </div>
            <p className="mt-1 t-caption text-muted-foreground">
              {source ? sourceSpellLabel(source) : "—"} · {SOURCE_HINT.wand}
            </p>
          </div>
        );
      })}

      {oneShots.map((source) => (
        <div
          key={source.id}
          className="mb-2 rounded-xl bg-muted/50 px-3 py-2.5"
          data-testid="magic-source"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex-1 t-body">
              {source.itemName}{" "}
              <span
                className="t-caption text-muted-foreground"
                data-testid={`consumable-left-${source.id}`}
              >
                осталось {source.quantity}
              </span>
            </span>
            <button
              type="button"
              aria-label={`Использовать: ${source.itemName}`}
              onClick={() => onConsume(source)}
              className="tap-mini flex items-center gap-1 rounded-full bg-primary px-3 py-1 t-caption font-semibold text-primary-foreground"
            >
              <ScrollText className="h-3.5 w-3.5" />
              Использовать
            </button>
          </div>
          <p className="mt-1 t-caption text-muted-foreground">
            {SOURCE_LABEL[source.kind]} · {sourceSpellLabel(source)},{" "}
            {source.rank} круг · {SOURCE_HINT[source.kind]}
          </p>
        </div>
      ))}
    </SectionCard>
  );
}

/* ------------------------------------------------------------------ */
/* Мелкие компоненты                                                   */
/* ------------------------------------------------------------------ */

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3 text-center">
      <div className="t-stat-sm">{value}</div>
      <div className="t-caption text-muted-foreground">{label}</div>
    </div>
  );
}

function SectionCard({
  icon,
  title,
  right,
  children,
}: {
  icon: ReactNode;
  title: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="px-4 pb-3">
      <div className="rounded-[22px] border border-border bg-card p-4">
        <div className="mb-2.5 flex items-center gap-2">
          {icon}
          <h2 className="t-card-title flex-1">{title}</h2>
          {right}
        </div>
        {children}
      </div>
    </section>
  );
}

function ChipList({
  ids,
  onRemove,
}: {
  ids: string[];
  onRemove: (id: string) => void;
}) {
  if (ids.length === 0) {
    return <p className="t-caption text-muted-foreground">Пока пусто.</p>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((id) => {
        const sp = findSpell(id);
        return (
          <span
            key={id}
            className="flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 t-caption font-semibold"
          >
            {sp?.name ?? id}
            <button
              type="button"
              aria-label="Убрать"
              onClick={() => onRemove(id)}
              className="text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        );
      })}
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-2.5 flex items-center gap-2 t-caption font-semibold text-primary"
    >
      <Plus className="h-4 w-4" />
      {label}
    </button>
  );
}

function IconChip({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="tap-mini flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 t-caption font-semibold"
    >
      {icon}
    </button>
  );
}

function SpellPicker({
  ctx,
  onClose,
}: {
  ctx: PickerCtx;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const list = ctx.spells.filter((s) =>
    s.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-black/40"
      onClick={onClose}
    >
      <div
        className="max-h-[75vh] w-full overflow-y-auto rounded-t-[24px] bg-background p-4"
        onClick={(e) => e.stopPropagation()}
        style={{
          paddingBottom: "calc(16px + env(safe-area-inset-bottom, 0px))",
        }}
      >
        <div className="mb-3 flex items-center gap-2">
          <h3 className="t-card-title flex-1">{ctx.title}</h3>
          <button
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
            className="rounded-full bg-muted p-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Поиск заклинания…"
          className="mb-3 w-full rounded-full border border-border bg-card px-4 py-2 t-body outline-none"
        />
        {list.length === 0 ? (
          <p className="py-6 text-center t-caption text-muted-foreground">
            Ничего не найдено. Набор заклинаний расширяемый.
          </p>
        ) : (
          <div className="space-y-1.5">
            {list.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  ctx.onPick(s.id);
                  onClose();
                }}
                className="flex w-full items-start gap-3 rounded-xl border border-border bg-card px-3 py-2.5 text-left"
              >
                <span className="flex-1">
                  <span className="block t-body font-semibold">{s.name}</span>
                  <span className="block t-caption text-muted-foreground">
                    {s.rank === 0 ? "кантрип" : `${s.rank} круг`} · {s.short}
                  </span>
                  {/* Дистанция, область, спасбросок и длительность лежат
                      отдельными полями, поэтому их видно, не открывая книгу. */}
                  {(s.range || s.area || s.save || s.duration) && (
                    <span className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 t-caption text-muted-foreground/80">
                      {s.range && <span>Дистанция: {s.range}</span>}
                      {s.area && <span>Область: {s.area}</span>}
                      {s.targets && <span>Цели: {s.targets}</span>}
                      {s.save && <span>Спасбросок: {s.save}</span>}
                      {s.duration && <span>Длительность: {s.duration}</span>}
                    </span>
                  )}
                </span>
                <span className="shrink-0 t-caption text-muted-foreground">
                  {s.actions}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({
  title,
  body,
  href,
  cta,
  extra,
}: {
  title: string;
  body: string;
  href: string;
  cta: string;
  extra?: ReactNode;
}) {
  return (
    <div className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-sm rounded-[22px] border border-border bg-card p-6 text-center">
        <Sparkles className="mx-auto mb-3 h-8 w-8 text-primary" />
        <h1 className="t-card-title mb-2">{title}</h1>
        <p className="mb-4 t-body text-muted-foreground">{body}</p>
        <Link
          href={href}
          className="press inline-flex items-center rounded-full bg-primary px-5 py-2 t-body font-semibold text-primary-foreground"
        >
          {cta}
        </Link>
        {extra}
      </div>
    </div>
  );
}
