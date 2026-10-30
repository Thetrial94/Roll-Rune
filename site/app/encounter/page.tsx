"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Swords,
  Dices,
  ShieldAlert,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { buildCombatants, createTracker } from "@/lib/tracker";
import { loadBattles, saveBattles, startBattle } from "@/lib/battles-store";
import {
  generateEncounters,
  encounterXp,
  classifyDifficulty,
  partyBudget,
  entryXp,
  adjustedLevel,
  TEMPLATE_LABEL,
  type Difficulty,
  type GeneratedEncounter,
  type EncounterEntry,
  type AdjustmentFlag,
} from "@/lib/encounter";
import {
  BESTIARY_CREATURES,
  BESTIARY_HAZARDS,
  BESTIARY_ENVIRONMENTS,
} from "@/lib/bestiary-data";
import { toast } from "sonner";
import { useGm } from "@/components/gm-provider";
import {
  campaignPartyMembers,
  getActiveCampaign,
  saveEncounter,
} from "@/lib/gm-store";

const DIFFICULTIES: { key: Difficulty; label: string }[] = [
  { key: "trivial", label: "Тривиальная" },
  { key: "low", label: "Лёгкая" },
  { key: "moderate", label: "Средняя" },
  { key: "severe", label: "Трудная" },
  { key: "extreme", label: "Экстремальная" },
];

/**
 * Размер и редкость — служебные черты, дескриптором врага они не работают:
 * «средний» ничего не говорит мастеру о том, кого он ставит на стол.
 */
const SERVICE_TRAITS = new Set([
  "мелкий",
  "маленький",
  "средний",
  "большой",
  "огромный",
  "гигантский",
  "необычный",
  "редкий",
  "уникальный",
]);

/** Дескрипторы врагов: гоблины, драконы, нежить — то, чем населяют бой. */
const KIND_TRAITS = Array.from(
  new Set(BESTIARY_CREATURES.flatMap((c) => c.traits)),
)
  .filter((t) => !SERVICE_TRAITS.has(t))
  .sort((a, b) => a.localeCompare(b, "ru"));

interface Ctx {
  partyLevel: number;
  partySize: number;
  difficulty: Difficulty;
}

export default function EncounterPage() {
  const { state: gmState, update } = useGm();
  const campaign = getActiveCampaign(gmState);

  // Значения берём из активной кампании, но мастер может их переопределить —
  // поэтому храним не сами числа, а поправку к кампании.
  const [levelOverride, setLevelOverride] = useState<number | null>(null);
  const [sizeOverride, setSizeOverride] = useState<number | null>(null);
  const partyLevel = levelOverride ?? campaign?.partyLevel ?? 3;
  const partySize =
    sizeOverride ?? (campaign?.members.length ? campaign.members.length : 4);

  const [difficulty, setDifficulty] = useState<Difficulty>("moderate");
  const [environment, setEnvironment] = useState<string>("");
  const [kind, setKind] = useState<string>("");
  const [variants, setVariants] = useState<GeneratedEncounter[] | null>(null);
  const [ctx, setCtx] = useState<Ctx | null>(null);
  const router = useRouter();

  function openInCombat(v: GeneratedEncounter) {
    if (!ctx) return;
    // Игроки активной кампании сразу попадают в очередь инициативы.
    const party = campaign ? campaignPartyMembers(campaign) : [];
    const combatants = buildCombatants(v.entries, party);
    const title = `${TEMPLATE_LABEL[v.template] ?? v.template} · ур. ${ctx.partyLevel}`;
    const tracker = createTracker(title, combatants, new Date().toISOString());
    // Новый бой попадает в журнал и становится открытым — предыдущие остаются.
    saveBattles(
      startBattle(loadBattles(), {
        tracker,
        campaignId: campaign?.id ?? null,
        xpAward: v.xpReward,
      }),
    );
    router.push("/encounter/run");
  }

  function saveToCampaign(v: GeneratedEncounter) {
    if (!campaign || !ctx) return;
    const name = `${TEMPLATE_LABEL[v.template] ?? v.template} · ур. ${ctx.partyLevel}`;
    update((prev) =>
      saveEncounter(prev, campaign.id, {
        name,
        entries: v.entries,
        partyLevel: ctx.partyLevel,
        partySize: ctx.partySize,
        difficulty: ctx.difficulty,
        totalXp: v.totalXp,
      }),
    );
    toast.success(`Бой сохранён в кампанию «${campaign.name}»`);
  }

  // Расчёт копеечный, мемоизация только мешала бы правилам линтера.
  const budget = partyBudget(difficulty, partySize);

  function generate() {
    const res = generateEncounters({
      partyLevel,
      partySize,
      difficulty,
      pool: BESTIARY_CREATURES,
      hazards: BESTIARY_HAZARDS,
      filters:
        environment || kind
          ? {
              ...(environment ? { environment } : {}),
              ...(kind ? { traitsAny: [kind] } : {}),
            }
          : undefined,
    });
    setVariants(res);
    setCtx({ partyLevel, partySize, difficulty });
  }

  // Меняет Elite/Weak у существа и пересчитывает XP/сложность варианта.
  function setAdjustment(vi: number, ei: number, flag: AdjustmentFlag) {
    setVariants((prev) => {
      if (!prev || !ctx) return prev;
      const next = prev.map((v, i) => {
        if (i !== vi) return v;
        const entries: EncounterEntry[] = v.entries.map((e, j) => {
          if (j !== ei || e.kind !== "creature") return e;
          return { ...e, adjustment: e.adjustment === flag ? "NONE" : flag };
        });
        const totalXp = encounterXp(entries, ctx.partyLevel);
        return {
          ...v,
          entries,
          totalXp,
          xpReward: totalXp,
          matchesDifficulty:
            classifyDifficulty(totalXp, ctx.partySize) === ctx.difficulty,
        };
      });
      return next;
    });
  }

  return (
    <div className="min-h-screen">
      <header className="px-4 pb-3 pt-2">
        <h1 className="t-screen-title flex items-center gap-2">
          <Swords className="h-6 w-6 text-primary" />
          Генератор столкновений
        </h1>
        <p className="t-caption mt-1 text-muted-foreground">
          Бюджет XP, шаблоны состава, Elite/Weak.
        </p>
        {campaign ? (
          <p className="t-caption mt-1 text-primary">
            Параметры из кампании «{campaign.name}»
            {campaign.members.length > 0
              ? ` · игроки попадут в очередь инициативы`
              : ""}
          </p>
        ) : (
          <p className="t-caption mt-1 text-amber-700 dark:text-amber-300">
            Ручной режим · кампания не выбрана, уровень партии {partyLevel},
            игроков {partySize}
          </p>
        )}
      </header>

      {/* Параметры одной сеткой: на планшете и шире они встают в три столбца,
          и пять полей занимают две строки вместо трёх с пустотой справа. */}
      <section className="px-4 pb-3">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <label className="rounded-2xl border border-border bg-card p-3">
            <span className="t-caption text-muted-foreground">
              Уровень партии
            </span>
            <input
              type="number"
              min={-1}
              max={20}
              value={partyLevel}
              onChange={(e) =>
                setLevelOverride(clampInt(e.target.value, -1, 20, 3))
              }
              className="mt-1 w-full bg-transparent t-stat-sm outline-none"
            />
          </label>
          <label className="rounded-2xl border border-border bg-card p-3">
            <span className="t-caption text-muted-foreground">Игроков</span>
            <input
              type="number"
              min={1}
              max={8}
              value={partySize}
              onChange={(e) =>
                setSizeOverride(clampInt(e.target.value, 1, 8, 4))
              }
              className="mt-1 w-full bg-transparent t-stat-sm outline-none"
            />
          </label>
          <label className="rounded-2xl border border-border bg-card p-3">
            <span className="t-caption text-muted-foreground">Сложность</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="mt-1 w-full bg-transparent t-body font-semibold outline-none"
            >
              {DIFFICULTIES.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <label className="rounded-2xl border border-border bg-card p-3">
            <span className="t-caption text-muted-foreground">Окружение</span>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className="mt-1 w-full bg-transparent t-body font-semibold outline-none"
            >
              <option value="">Любое</option>
              {BESTIARY_ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
          </label>

          <label className="rounded-2xl border border-border bg-card p-3">
            <span className="t-caption text-muted-foreground">
              Кто нападает
            </span>
            <select
              aria-label="Кто нападает"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="mt-1 w-full bg-transparent t-body font-semibold outline-none"
            >
              <option value="">Кто угодно</option>
              {KIND_TRAITS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={generate}
            className="tap-target flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 t-body font-semibold text-primary-foreground"
          >
            <Dices className="h-5 w-5" />
            Сгенерировать
          </button>
          <div className="shrink-0 text-right">
            <div className="t-caption text-muted-foreground">Бюджет</div>
            <div className="t-stat-sm">{budget} XP</div>
          </div>
        </div>
      </section>

      {/* Результаты */}
      {!variants ? (
        <section className="px-4 pb-6">
          <div className="rounded-[22px] border border-dashed border-border bg-card/60 p-6 text-center">
            <Dices className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-2 t-body font-semibold">Состав ещё не собран</p>
            <p className="mx-auto mt-1 max-w-md t-caption text-muted-foreground">
              Нажмите «Сгенерировать» — придут шесть вариантов на выбранный
              бюджет: босс с миньонами, дуэт, труппа и другие. Каждый можно
              отправить в бой или сохранить в кампанию.
            </p>
          </div>
        </section>
      ) : null}

      {variants && ctx ? (
        <section className="px-4 pb-4 space-y-3">
          {variants.map((v, vi) => (
            <VariantCard
              key={`${v.template}-${vi}`}
              v={v}
              ctx={ctx}
              onAdjust={(ei, flag) => setAdjustment(vi, ei, flag)}
              onRun={() => openInCombat(v)}
              onSave={campaign ? () => saveToCampaign(v) : undefined}
            />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function VariantCard({
  v,
  ctx,
  onAdjust,
  onRun,
  onSave,
}: {
  v: GeneratedEncounter;
  ctx: Ctx;
  onAdjust: (entryIndex: number, flag: AdjustmentFlag) => void;
  onRun: () => void;
  onSave?: () => void;
}) {
  return (
    <div className="rounded-[22px] border border-border bg-card p-4">
      <div className="mb-2 flex items-center gap-2">
        <span className="t-card-title flex-1">
          {TEMPLATE_LABEL[v.template] ?? v.template}
        </span>
        <span
          className="rounded-full px-2.5 py-1 t-caption font-semibold"
          style={{
            background: v.matchesDifficulty
              ? "color-mix(in srgb, var(--color-primary) 20%, transparent)"
              : "color-mix(in srgb, var(--color-accent) 20%, transparent)",
            color: v.matchesDifficulty
              ? "var(--pine-600)"
              : "var(--copper-600)",
          }}
        >
          {v.totalXp} / {v.budget} XP
        </span>
      </div>

      <p className="mb-2 t-caption text-muted-foreground">
        Фактическая сложность: {DIFFICULTIES.find((d) => d.key === classifyDifficulty(v.totalXp, ctx.partySize))?.label}
        {!v.matchesDifficulty && " · отличается от выбранной"}
      </p>

      {v.warning ? (
        <p className="mb-2 flex items-center gap-1.5 t-caption text-[var(--copper-600)]">
          <ShieldAlert className="h-4 w-4" />
          {v.warning}
        </p>
      ) : null}

      <ul className="space-y-1.5">
        {v.entries.map((e, ei) => (
          <li
            key={ei}
            className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2"
          >
            {e.kind === "hazard" ? (
              <span className="flex-1 t-body">
                <span className="font-semibold">{e.hazard.name}</span>
                <span className="t-caption text-muted-foreground">
                  {" "}
                  · опасность ур. {e.hazard.level}
                  {e.hazard.complex ? " (сложная)" : ""}
                </span>
              </span>
            ) : (
              <>
                <span className="flex-1 t-body">
                  <span className="font-semibold">
                    {e.count > 1 ? `${e.count}× ` : ""}
                    {e.creature.name}
                  </span>
                  <span className="t-caption text-muted-foreground">
                    {" "}
                    · ур. {adjustedLevel(e.creature.level, e.adjustment)}
                    {e.adjustment !== "NONE"
                      ? ` (${e.adjustment === "ELITE" ? "Elite" : "Weak"})`
                      : ""}{" "}
                    · {entryXp(e, ctx.partyLevel)} XP
                  </span>
                </span>
                <button
                  type="button"
                  aria-label="Elite"
                  onClick={() => onAdjust(ei, "ELITE")}
                  className="flex h-7 w-7 items-center justify-center rounded-full"
                  style={{
                    background:
                      e.adjustment === "ELITE"
                        ? "var(--pine-600)"
                        : "rgba(0,0,0,.06)",
                    color: e.adjustment === "ELITE" ? "#fff" : "inherit",
                  }}
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Weak"
                  onClick={() => onAdjust(ei, "WEAK")}
                  className="flex h-7 w-7 items-center justify-center rounded-full"
                  style={{
                    background:
                      e.adjustment === "WEAK"
                        ? "var(--copper-600)"
                        : "rgba(0,0,0,.06)",
                    color: e.adjustment === "WEAK" ? "#fff" : "inherit",
                  }}
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center gap-2">
        <span className="flex-1 t-caption text-muted-foreground">
          Награда игрокам: {v.xpReward} XP
        </span>
        {onSave ? (
          <button
            type="button"
            onClick={onSave}
            className="tap-target flex items-center rounded-full border border-border px-4 t-caption font-semibold"
          >
            Сохранить
          </button>
        ) : null}
        <button
          type="button"
          onClick={onRun}
          className="tap-target flex items-center rounded-full bg-accent px-4 t-caption font-semibold text-white"
        >
          Открыть в бою
        </button>
      </div>
    </div>
  );
}

function clampInt(
  raw: string,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}
