"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  Heart,
  Footprints,
  Languages,
  Sparkles,
  FileDown,
  Pencil,
  Shield,
  ShieldPlus,
  Zap,
  ChevronDown,
  Printer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ValueTooltip } from "@/components/value-tooltip";
import { AttackSection } from "@/components/attack-section";
import { ConditionsPanel } from "@/components/conditions-panel";
import { useTableSnapshot } from "@/components/use-table-battle";
import { battleFromTable, conditionsFromTable } from "@/lib/battle";
import type { Pf2eCharacter } from "@/lib/models";
import {
  computeSkillTotal,
  effectiveSpeed,
  getProficiencyBonus,
  getArmorCheckPenalty,
  syncSkillModifiers,
  hasUntrainedImprovisation,
} from "@/lib/models";
import { derivePlayerFeatEffects } from "@/lib/feat-mechanics";
import { getWeaponProficienciesForClass } from "@/lib/weapon-proficiencies";
import { getArmorProficienciesForClass } from "@/lib/armor-proficiencies";
import { getCharacterProficiencies } from "@/lib/class-proficiencies";
import {
  computeAc,
  coverAcContribution,
  saveBreakdown,
} from "@/lib/combat-calc";
import {
  getWeaponProficiencyRank,
  meleeAttackAbility,
} from "@/lib/attack-utils";
import { exportCharacterPdf } from "@/lib/pdf-export";
import { portraitDataUrl } from "@/lib/portrait-image";
import { characterPortraitUrl } from "@/lib/character-portrait";
import { isDesktopApp } from "@/lib/app-mode";
import { toast } from "sonner";
import { exportPrintKit } from "@/lib/print-kit-pdf";
import type { InventoryItem } from "@/lib/models";
import { CharacterPortrait } from "@/components/character-portrait";
import { useActiveCharacter } from "@/components/character-provider";
import type { EquipmentBonuses } from "@/lib/combat-stats";
import { describeChoice } from "@/lib/class-choices";
import { getHpBreakdown } from "@/lib/hp-breakdown";
import {
  getPerceptionBreakdown,
  perceptionTotal,
  initiativeTotal,
} from "@/lib/perception-breakdown";
import { RollProvider, RollableValue } from "@/components/roll-panel";
import {
  getAcBreakdown,
  getClassDcBreakdown,
  getSpeedBreakdown,
} from "@/lib/stat-breakdowns";
import { ProficiencyCells } from "@/components/proficiency-cells";
import {
  getSpellById,
  getFocusSpellById,
  getRichSpellById,
} from "@/lib/spells-data";
import { SpellDetails } from "@/components/spell-details";
import { InnateSpellsPanel } from "@/components/innate-spells-panel";
import { getFeatsByIds, featTypeLabels, type Feat } from "@/lib/feats-data";
import { FeatDetails } from "@/components/feat-details";
import { featNumericEffects } from "@/lib/feat-summary";
import { formatAncestry, splitAncestry } from "@/lib/ancestries";
import { TERRAIN_OPTIONS, PREY_OPTIONS } from "@/lib/feats-data-extended";

const PROFICIENCY_NAMES: Record<string, string> = {
  untrained: "Неизучено",
  trained: "Изучено",
  expert: "Эксперт",
  master: "Мастер",
  legendary: "Легенда",
};

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

function signed(value: number): string {
  return value >= 0 ? `+${value}` : String(value);
}

const ABILITIES = [
  { key: "strength", label: "СИЛ", short: "сил" },
  { key: "dexterity", label: "ЛОВ", short: "лов" },
  { key: "constitution", label: "ТЕЛ", short: "тел" },
  { key: "intelligence", label: "ИНТ", short: "инт" },
  { key: "wisdom", label: "МУД", short: "муд" },
  { key: "charisma", label: "ХАР", short: "хар" },
] as const;

const SAVE_KEYS = ["fortitude", "reflex", "will"] as const;

const SAVE_LABELS: Record<string, string> = {
  fortitude: "Стойкость",
  reflex: "Реакция",
  will: "Воля",
};

/**
 * Поле шапки листа. Пустые поля на телефоне не занимают строку: у персонажа
 * без божества и без черт половина шапки была подписями без значений, и ради
 * них приходилось прокручивать экран.
 */
function SheetField({
  label,
  value,
  always = false,
  bold = false,
  note,
  title,
}: {
  label: string;
  value: string;
  always?: boolean;
  bold?: boolean;
  note?: string;
  title?: string;
}) {
  const filled = value.trim().length > 0;
  if (!filled && !always) return null;
  return (
    <div title={title}>
      <label className="t-caption font-medium text-muted-foreground uppercase">
        {label}
      </label>
      <div className={`t-body ${bold ? "font-bold" : ""}`}>
        {filled ? value : "—"}
      </div>
      {note ? <p className="mt-0.5 t-caption text-accent">{note}</p> : null}
    </div>
  );
}

/**
 * Выгружает PDF и говорит, куда он делся.
 *
 * Настольная программа сохраняет файл в папку загрузок молча — так задумано,
 * чтобы посреди игры не выскакивал диалог сохранения. Но на экране при этом не
 * происходило ровным счётом ничего, и кнопка выглядела сломанной: человек
 * жмёт, ждёт, ничего не видит и жмёт ещё раз.
 */
function savedPdf(run: () => string | Promise<string>): void {
  void (async () => {
  try {
    const fileName = await run();
    toast.success(
      isDesktopApp()
        ? `PDF сохранён в папку загрузок: ${fileName}`
        : `PDF сохранён: ${fileName}`,
    );
  } catch (e) {
    toast.error(
      e instanceof Error ? `Не вышло собрать PDF: ${e.message}` : "Не вышло собрать PDF",
    );
  }
  })();
}

export function CharacterSheetView() {
  const [character, setCharacter] = useState<
    (Pf2eCharacter & { _equipmentBonuses?: EquipmentBonuses }) | null
  >(null);
  const [loaded, setLoaded] = useState(false);
  const { activeCharacter } = useActiveCharacter();

  useEffect(() => {
    const params = activeCharacter
      ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
      : "";
    fetch(`/api/character${params}`)
      // Отказ сервера — это «персонажа нет», а не битые данные в состоянии:
      // иначе экран падает на первом же обращении к полям.
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) {
          setCharacter(null);
          setLoaded(true);
          return;
        }
        if (data.skills) {
          // Модификаторы навыков считаем по актуальным характеристикам
          // персонажа и учитываем Импровизацию без обучения.
          data.skills = syncSkillModifiers(data);
        }
        if (
          !data.weaponProficiencies ||
          data.weaponProficiencies.length === 0
        ) {
          data.weaponProficiencies = getWeaponProficienciesForClass(
            data.characterClass,
            data.level,
            data.classChoices,
            data.feats,
            data.featChoices,
          );
        }
        if (!data.armorProficiencies || data.armorProficiencies.length === 0) {
          data.armorProficiencies = getArmorProficienciesForClass(
            data.characterClass,
            data.level,
            data.classChoices,
            data.feats,
          );
        }
        setCharacter(data);
        setLoaded(true);
      })
      .catch(() => {
        setLoaded(true);
      });
  }, [activeCharacter]);

  // Что персонаж выбрал внутри классовых особенностей: ремесло, доктрина,
  // кровь, орден. Показывается рядом с божеством и мировоззрением — это такая
  // же часть того, кто он, а не служебное поле.
  const classChoiceRows = Object.entries(character?.classChoices ?? {})
    .map(([key, optionId]) => {
      const found = describeChoice(key, optionId);
      if (!found) return null;
      return {
        key,
        title: found.choice.title,
        value: found.option.name,
        short: found.option.short,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  /**
   * Правки прямо с листа для чтения: «Умирает», «Ранен» и поднятый щит.
   *
   * Эти три вещи меняются посреди боя, а не в редактировании: их значение
   * лежит на листе (оно одно на всё приложение), поэтому панель состояний и
   * кнопка щита сохраняют лист тем же PUT, которым его сохраняет
   * редактирование.
   */
  const patchCharacter = useCallback(
    (patch: Partial<Pf2eCharacter>) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        const changed = Object.entries(patch).some(
          ([key, value]) => prev[key as keyof Pf2eCharacter] !== value,
        );
        if (!changed) return prev;
        const next = { ...prev, ...patch };
        const params = activeCharacter
          ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
          : "";
        // Отправляем лист без служебного поля с бонусами экипировки: оно
        // считается на лету и в схеме листа его нет.
        const payload: Record<string, unknown> = { ...next };
        delete payload._equipmentBonuses;
        void fetch(`/api/character${params}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
          .then((res) => {
            if (!res.ok) toast.error("Не удалось сохранить изменение");
          })
          .catch(() => {
            toast.error("Не удалось сохранить изменение");
          });
        return next;
      });
    },
    [activeCharacter],
  );

  // Состояния, повешенные мастером: приезжают со стола и входят в броски.
  const table = useTableSnapshot();
  const tableConditions = useMemo(
    () =>
      conditionsFromTable(
        table.snapshot?.battle
          ? battleFromTable(table.snapshot.battle, activeCharacter?.name)
          : null,
      ),
    [table.snapshot, activeCharacter?.name],
  );

  const saveSheetCondition = useCallback(
    (key: "dying" | "wounded", value: number) => patchCharacter({ [key]: value }),
    [patchCharacter],
  );

  if (!loaded) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-6 w-48" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-32" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!character) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="t-body text-muted-foreground mb-4">
            У вас ещё нет персонажа
          </p>
          <Button render={<Link href="/characters" />} nativeButton={false}>
            Создать персонажа
          </Button>
        </CardContent>
      </Card>
    );
  }

  const bonuses = character._equipmentBonuses ?? {
    ac: 0,
    fortitude: 0,
    reflex: 0,
    will: 0,
    meleeAttack: 0,
    rangedAttack: 0,
    meleeDamage: 0,
    rangedDamage: 0,
  };

  // Ранг владения берётся по надетому оружию и классу, а не захардкожен.
  const meleeProficiency = getWeaponProficiencyRank(
    character,
    character.meleeAttacks[0]?.name ?? "",
  );
  const rangedProficiency = getWeaponProficiencyRank(
    character,
    character.rangedAttacks[0]?.name ?? "",
  );
  const meleeAbility = meleeAttackAbility(character);

  // Постоянные эффекты выбранных черт (бонусы к навыкам/спасброскам и т.п.).
  const featFx = derivePlayerFeatEffects(character.feats);

  const classProfs = getCharacterProficiencies(character);

  return (
    <RollProvider
      characterId={character.id}
      sheet={{ dying: character.dying, wounded: character.wounded }}
      fromTable={tableConditions}
    >
      <div className="space-y-3 max-w-5xl xl:max-w-[88rem] mx-auto">
        {/* Кнопки листа. Раньше они стояли по центру крупной полосой и
            перетягивали внимание с самого листа: первое, что видел игрок,
            открыв персонажа, — три кнопки, а не его числа. Теперь они прижаты
            вправо, к той же кромке, что и вкладки сверху; на телефоне
            по-прежнему растягиваются на всю ширину. */}
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            render={<Link href="/character/edit" />}
            size="lg"
            className="gap-2 max-sm:flex-1"
            nativeButton={false}
          >
            <Pencil className="h-4 w-4" />
            Редактировать
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              savedPdf(async () =>
                exportCharacterPdf(character, {
                  // Портрет тот же, что в шапке листа: игрок узнаёт свой лист
                  // по лицу, а не по имени файла.
                  portrait: await portraitDataUrl(
                    characterPortraitUrl(character),
                  ),
                }),
              )
            }
            size="lg"
            className="gap-2 max-sm:flex-1"
          >
            <FileDown className="h-4 w-4" />
            Экспорт в PDF
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              // Расходники берём из инвентаря: на листе его нет, а вычёркивать
              // за столом чаще всего приходится именно зелья.
              let items: InventoryItem[] = [];
              try {
                const res = await fetch("/api/inventory");
                if (res.ok) items = await res.json();
              } catch {
                // Без инвентаря набор всё равно полезен: хиты, очки, состояния.
              }
              savedPdf(() => exportPrintKit(character, items));
            }}
            size="lg"
            className="gap-2 max-sm:flex-1"
            title="Лист для стола: хиты клетками, ячейки кружками, состояния списком"
          >
            <Printer className="h-4 w-4" />
            Печатный набор
          </Button>
        </div>

        {/* Числа, которые за столом спрашивают вслух: «какое у тебя КД?»,
            «кинь Волю», «сколько Внимание?». На листе они есть, но разложены
            по трём картам, и на телефоне до Воли надо долистать. Здесь они
            стоят одной строкой сразу под шапкой — и по ним же бросают.

            Строка не заменяет карты: там у каждого числа расшифровка,
            редактирование и соседние поля. Здесь — только ответ. */}
        <Card className="py-0 ring-1 ring-border">
          <CardContent className="flex flex-wrap items-stretch gap-x-5 gap-y-2 p-3">
            <QuickValue label="КД" value={computeAc(character, bonuses.ac)}>
              <ValueTooltip {...getAcBreakdown(character, bonuses.ac)}>
                <span className="t-card-title font-bold">
                  {computeAc(character, bonuses.ac)}
                </span>
              </ValueTooltip>
            </QuickValue>
            {SAVE_KEYS.map((sk) => {
              const skey = sk as "fortitude" | "reflex" | "will";
              const parts = saveBreakdown(character, skey, bonuses);
              return (
                <QuickValue key={sk} label={SAVE_LABELS[sk]} value={parts.total}>
                  <RollableValue
                    label={SAVE_LABELS[sk]}
                    slot={{ type: "save", save: skey }}
                    modifier={parts.total}
                  >
                    <span className="t-card-title font-bold">
                      {signed(parts.total)}
                    </span>
                  </RollableValue>
                </QuickValue>
              );
            })}
            <QuickValue label="Внимание" value={perceptionTotal(character)}>
              <ValueTooltip {...getPerceptionBreakdown(character)}>
                <RollableValue
                  label="Внимание"
                  slot={{ type: "perception" }}
                  modifier={perceptionTotal(character)}
                >
                  <span className="t-card-title font-bold">
                    {signed(perceptionTotal(character))}
                  </span>
                </RollableValue>
              </ValueTooltip>
            </QuickValue>
            <QuickValue label="КС класса" value={character.classDc}>
              <ValueTooltip {...getClassDcBreakdown(character)}>
                <span className="t-card-title font-bold">
                  {character.classDc}
                </span>
              </ValueTooltip>
            </QuickValue>
            <QuickValue label="Скорость" value={effectiveSpeed(character)}>
              <ValueTooltip {...getSpeedBreakdown(character)}>
                <span className="t-card-title font-bold">
                  {effectiveSpeed(character)} фт
                </span>
              </ValueTooltip>
            </QuickValue>
          </CardContent>
        </Card>

        {/* Header */}
        <Card className="py-0 ring-1 ring-border">
          <CardContent className="p-4">
            {/* mb-3 здесь стоял впустую: под этим блоком в карте ничего нет,
                и вместе с py-4 самой карты он давал полсотни точек пустоты
                под шапкой листа. */}
            <div className="flex items-start gap-3">
              {/* Лицо персонажа: подбирается по расе и классу, если игрок не
                  выбрал своё. Раньше здесь был значок системы — он ничего не
                  говорил о том, чей это лист. */}
              <CharacterPortrait character={character} size={40} rounded="square" />
              <div className="grid flex-1 gap-x-4 gap-y-1.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
                <SheetField label="Имя" value={character.name} always bold />
                <SheetField label="Игрок" value={character.playerName} />
                <SheetField
                  label="Народ и наследие"
                  value={formatAncestry(character)}
                  always
                  note={
                    splitAncestry(character).inferred
                      ? "Народ выведен: персонаж заведён до разделения народов и наследий. Уточните его в редактировании."
                      : undefined
                  }
                />
                {character.gender && (
                  <SheetField
                    label="Пол"
                    value={character.gender === "female" ? "Женский" : "Мужской"}
                  />
                )}
                <SheetField label="Предыстория" value={character.background} />
                <SheetField label="Класс" value={character.characterClass} always />
                <SheetField label="Размер" value={character.size} />
                <SheetField label="Мировоззрение" value={character.alignment} />
                <SheetField label="Черты" value={character.traits} />
                <SheetField label="Божество" value={character.deity} />
                <SheetField label="Уровень" value={String(character.level)} always bold />
                {classChoiceRows.map((row) => (
                  <SheetField
                    key={row.key}
                    label={row.title}
                    value={row.value}
                    title={row.short}
                  />
                ))}
                <SheetField
                  label="Очки героя"
                  value={String(character.heroPoints)}
                  always
                />
              </div>
            </div>
          </CardContent>
        </Card>


        {/* Две колонки листа. Раньше сверху во всю ширину стояли три карты
            разной высоты — под самой короткой полтораста точек пустоты, — а
            таблица навыков начиналась ниже сгиба. Теперь всё, что описывает
            персонажа числами, ушло в левый столбец, а навыки видны сразу. */}
        <div
          data-testid="sheet-columns"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 items-start gap-3"
        >
          {/* Левый столбец: характеристики, защита, здоровье, скорость, состояния. */}
          <div data-sheet-col="1" className="space-y-3">
          {/* Характеристики, КД со спасбросками и здоровье. На телефоне
              идут подряд, на планшете — тремя картами в ряд, а от средней
              ширины уезжают в левый столбец и встают друг под друга: справа
              в это время стоят навыки, ради которых лист и открывают. */}
          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 gap-3">
            {/* Left column: Abilities */}
            <Card className="ring-1 ring-border">
              <CardContent className="p-3 space-y-2">
                <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1">
                  Характеристики
                </h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {ABILITIES.map((a) => {
                    const value = character[
                      a.key as keyof Pf2eCharacter
                    ] as number;
                    const mod = abilityMod(value);
                    const modTooltip = {
                      formula: "(значение − 10) ÷ 2",
                      lines: [
                        { label: a.label, value: String(value) },
                        { label: `(${value} − 10) ÷ 2`, value: String(mod) },
                      ],
                      total: `${mod >= 0 ? "+" : ""}${mod}`,
                    };
                    const valTooltip = {
                      formula: "Исходное значение",
                      lines: [{ label: a.label, value: String(value) }],
                      total: String(value),
                    };
                    return (
                      <div
                        key={a.key}
                        className="flex items-center gap-1.5 rounded border p-1.5 bg-card/50"
                      >
                        <ValueTooltip {...modTooltip}>
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-accent bg-accent/10 t-body font-bold text-foreground">
                            {mod >= 0 ? `+${mod}` : mod}
                          </div>
                        </ValueTooltip>
                        <div className="flex-1 min-w-0">
                          <div className="t-caption font-medium text-muted-foreground uppercase">
                            {a.label}
                          </div>
                          <ValueTooltip {...valTooltip}>
                            <div className="t-caption font-bold">{value}</div>
                          </ValueTooltip>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="border-t pt-2 flex items-center justify-between">
                  <span className="t-caption font-medium text-muted-foreground">
                    КС класса
                  </span>
                  <ValueTooltip {...getClassDcBreakdown(character)}>
                    <span className="t-body font-bold">{character.classDc}</span>
                  </ValueTooltip>
                </div>
              </CardContent>
            </Card>

            {/* Center column: AC + Saves */}
            <Card className="ring-1 ring-border">
              <CardContent className="p-3 space-y-2">
                <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1">
                  КД и Спасброски
                </h3>
                {/* AC */}
                <div className="flex items-start gap-3 mb-2">
                  <div className="flex flex-col items-center">
                    <ValueTooltip {...getAcBreakdown(character, bonuses.ac)}>
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-chart-3 bg-chart-3/10 text-lg font-bold text-chart-3">
                        {computeAc(character, bonuses.ac)}
                      </div>
                    </ValueTooltip>
                    <span className="t-caption text-muted-foreground mt-0.5">
                      КД
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 t-caption">
                      <div className="flex items-center gap-1">
                        <span className="t-caption text-muted-foreground">
                          База:
                        </span>
                        <span>{character.acBase}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="t-caption text-muted-foreground">
                          Доспех:
                        </span>
                        <span>{character.acArmor}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="t-caption text-muted-foreground">
                          Щит:
                        </span>
                        <span>{character.acShield}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="t-caption text-muted-foreground">
                          Бонус:
                        </span>
                        <span>{character.acBonus}</span>
                      </div>
                    </div>
                    {bonuses.ac > 0 && (
                      <div className="flex items-center gap-1 mt-1 t-caption text-primary">
                        <ShieldPlus className="h-3 w-3" />
                        <span>Руны: +{bonuses.ac}</span>
                      </div>
                    )}
                    <div className="flex gap-3 mt-1 t-caption text-muted-foreground">
                      <span>Доспех: {character.armorType}</span>
                      {character.shield && <span>Щит: {character.shield}</span>}
                    </div>
                    {/* «Поднять щит» — действие, и до него бонус к КД не
                        считается. Кнопка стоит на листе для чтения, потому что
                        щит поднимают посреди боя, а не в редактировании. */}
                    {character.shield || (character.acShield ?? 0) > 0 ? (
                      <button
                        type="button"
                        aria-pressed={character.shieldRaised ? true : false}
                        aria-label="Поднять щит"
                        onClick={() =>
                          patchCharacter({
                            shieldRaised: !character.shieldRaised,
                          })
                        }
                        className={`tap-target mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-3 t-caption font-medium transition-colors ${
                          character.shieldRaised
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border-strong text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Shield className="h-3.5 w-3.5" />
                        {character.shieldRaised
                          ? `Щит поднят: +${character.acShield ?? 0} к КД`
                          : "Поднять щит"}
                      </button>
                    ) : null}
                    {/* «Укрыться» — тоже действие боевого хода, поэтому кнопка
                        живёт здесь же, рядом со щитом: башенный щит и укрытие
                        работают в паре. */}
                    <button
                      type="button"
                      aria-pressed={character.takingCover ? true : false}
                      aria-label="Укрыться"
                      onClick={() =>
                        patchCharacter({ takingCover: !character.takingCover })
                      }
                      className={`tap-target mt-1.5 ml-1.5 inline-flex items-center gap-1.5 rounded-full border px-3 t-caption font-medium transition-colors ${
                        character.takingCover
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border-strong text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {character.takingCover
                        ? `В укрытии: +${coverAcContribution(character)} к КД`
                        : "Укрыться"}
                    </button>
                  </div>
                </div>

                {/* Saving Throws */}
                {SAVE_KEYS.map((sk) => {
                  const skey = sk as "fortitude" | "reflex" | "will";
                  // Число считается по правилам, а не берётся из листа:
                  // вписанный вручную ноль при экспертном владении делал лист
                  // сломанным на вид.
                  const parts = saveBreakdown(character, skey, bonuses);
                  const { ability, item, temp } = parts;
                  const base = parts.proficiency;
                  const runeBonus = parts.rune;
                  const saveFeatBonus = parts.feat;
                  const totalWithBonuses = parts.total;
                  const label = SAVE_LABELS[sk];
                  return (
                    <div key={sk} className="rounded border p-1.5 bg-card/50">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="t-caption font-semibold text-foreground w-16">
                          {label}
                        </span>
                        <ValueTooltip
                          formula="модификатор + владение + предмет + временный + руны"
                          lines={[
                            {
                              label: "Модификатор",
                              value: `${ability >= 0 ? "+" : ""}${ability}`,
                            },
                            {
                              label: `Владение (${PROFICIENCY_NAMES[classProfs[skey]]})`,
                              value: `+${base}`,
                            },
                            {
                              label: "Предмет",
                              value: `${item >= 0 ? "+" : ""}${item}`,
                            },
                            {
                              label: "Временный",
                              value: `${temp >= 0 ? "+" : ""}${temp}`,
                            },
                            ...(runeBonus > 0
                              ? [{ label: "Руны", value: `+${runeBonus}` }]
                              : []),
                            ...(saveFeatBonus !== 0
                              ? [{ label: "Черты", value: signed(saveFeatBonus) }]
                              : []),
                          ]}
                          total={String(totalWithBonuses)}
                        >
                          <RollableValue
                            label={label}
                            slot={{ type: "save", save: skey }}
                            modifier={totalWithBonuses}
                          >
                            <span className="t-body font-bold">
                              {totalWithBonuses}
                            </span>
                          </RollableValue>
                        </ValueTooltip>
                        {runeBonus > 0 && (
                          <span className="t-caption text-primary font-medium">
                            +{runeBonus}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-1 t-caption text-muted-foreground">
                        <span>База: {base}</span>
                        <span>Способн: {ability}</span>
                        <span>Предм: {item}</span>
                        <span>Врем: {temp}</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Right column: HP + Perception */}
            <Card className="ring-1 ring-border">
              <CardContent className="p-3 space-y-2">
                <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1">
                  Здоровье и Внимание
                </h3>

                {/* HP */}
                <div className="rounded border p-2 bg-card/50">
                  <div className="flex items-center gap-2 mb-1">
                    <Heart className="h-4 w-4 text-destructive" />
                    <span className="t-caption font-semibold text-foreground">
                      ОЗ
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <ValueTooltip {...getHpBreakdown(character)}>
                      <span className="t-body font-bold text-destructive">
                        {character.hpCurrent} / {character.hpMax}
                      </span>
                    </ValueTooltip>
                    {character.hpTemp > 0 && (
                      <span className="t-caption text-chart-3">
                        (+{character.hpTemp})
                      </span>
                    )}
                  </div>
                </div>

                {/* Dying/Wounded */}
                <div className="grid grid-cols-2 gap-1">
                  <div className="rounded border p-1.5 bg-card/50">
                    <span className="t-caption font-medium text-muted-foreground">
                      Умирание
                    </span>
                    <div className="t-body font-bold">{character.dying}</div>
                  </div>
                  <div className="rounded border p-1.5 bg-card/50">
                    <span className="t-caption font-medium text-muted-foreground">
                      Ранен
                    </span>
                    <div className="t-body font-bold">{character.wounded}</div>
                  </div>
                </div>

                {/* Resistances / Immunities / Conditions */}
                <div className="space-y-1 t-caption">
                  {character.resistances && (
                    <div>
                      <span className="text-muted-foreground">
                        Сопротивления:
                      </span>{" "}
                      {character.resistances}
                    </div>
                  )}
                  {character.immunities && (
                    <div>
                      <span className="text-muted-foreground">Иммунитеты:</span>{" "}
                      {character.immunities}
                    </div>
                  )}
                  {character.conditions && (
                    <div>
                      <span className="text-muted-foreground">
                        Заметка о состояниях:
                      </span>{" "}
                      {character.conditions}
                    </div>
                  )}
                </div>

                {/* Perception */}
                <div className="rounded border p-2 bg-card/50">
                  <div className="flex items-center gap-2 mb-1">
                    <ValueTooltip {...getPerceptionBreakdown(character)}>
                      <RollableValue
                        label="Внимание"
                        slot={{ type: "perception" }}
                        modifier={perceptionTotal(character)}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-chart-4 bg-chart-4/10 text-base font-bold text-chart-4">
                          {perceptionTotal(character)}
                        </div>
                      </RollableValue>
                    </ValueTooltip>
                    <div>
                      <span className="t-caption font-semibold text-foreground">
                        Внимание
                      </span>
                      {character.senses && (
                        <div className="t-caption text-muted-foreground">
                          {character.senses}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
            {/* Speed */}
            <Card className="py-0 ring-1 ring-border">
              <CardContent className="py-0.5 px-2">
                <div className="flex items-center gap-1">
                  <Footprints className="h-4 w-4 text-chart-3" />
                  <ValueTooltip {...getSpeedBreakdown(character)}>
                    <span className="t-caption font-semibold">
                      {effectiveSpeed(character)} фт
                    </span>
                  </ValueTooltip>
                  {character.speedTypes && character.speedTypes !== "—" && (
                    <span className="t-caption text-muted-foreground">
                      ({character.speedTypes})
                    </span>
                  )}
                  <Separator orientation="vertical" className="h-3" />
                  <Zap className="h-4 w-4 text-accent" />
                  <span className="t-caption text-muted-foreground">
                    Инициатива
                  </span>
                  <span className="t-caption font-semibold">
                    {initiativeTotal(character)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Состояния: влияют на броски с листа */}
            <ConditionsPanel
              characterId={character.id}
              feats={character.feats}
              sheet={{ dying: character.dying, wounded: character.wounded }}
              onSheetChange={saveSheetCondition}
              fromTable={tableConditions}
            />
          </div>

          {/* Средний столбец: навыки, языки, черты. */}
          <div data-sheet-col="2" className="space-y-3">
            <Card className="py-0 ring-1 ring-border">
              <CardContent className="p-2">
                <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  Навыки
                </h3>
                <div className="grid grid-cols-3 gap-1 t-caption text-muted-foreground font-medium px-1 mb-0.5">
                  <span>Навык</span>
                  <span className="text-center">Итог</span>
                  <span className="text-center">Владение</span>
                </div>
                <div className="space-y-0.5">
                  {character.skills.map((skill, i) => {
                    const improv = hasUntrainedImprovisation(character);
                    const skillFeatBonus = featFx.skillBonuses[skill.name] ?? 0;
                    const computedTotal = computeSkillTotal(
                      character.level,
                      skill,
                      improv,
                      character.armorCheckPenalty ?? 0,
                      skillFeatBonus,
                    );
                    const armorPenalty = getArmorCheckPenalty(
                      skill.name,
                      character.armorCheckPenalty ?? 0,
                    );
                    return (
                      <div
                        key={i}
                        className="grid grid-cols-3 gap-1 t-caption items-center"
                      >
                        <span className="truncate">{skill.name}</span>
                        <ValueTooltip
                          formula="модификатор + владение + предмет + временный − штраф брони"
                          lines={[
                            {
                              label: "Модификатор",
                              value: signed(skill.ability),
                            },
                            {
                              label: `Владение (${PROFICIENCY_NAMES[skill.proficiencyLevel]})`,
                              value: `+${getProficiencyBonus(character.level, skill.proficiencyLevel, improv)}`,
                            },
                            {
                              label: "Предмет",
                              value: signed(skill.item),
                            },
                            {
                              label: "Временный",
                              value: signed(skill.temp),
                            },
                            ...(skillFeatBonus !== 0
                              ? [
                                  {
                                    label: "Черты",
                                    value: signed(skillFeatBonus),
                                  },
                                ]
                              : []),
                            {
                              label: "Штраф брони",
                              value:
                                armorPenalty > 0 ? `−${armorPenalty}` : "0",
                            },
                          ]}
                          total={signed(computedTotal)}
                        >
                          <RollableValue
                            label={skill.name}
                            slot={{ type: "skill", name: skill.name }}
                            modifier={computedTotal}
                            className="w-full justify-center"
                          >
                            <span className="font-bold text-primary">
                              {signed(computedTotal)}
                            </span>
                          </RollableValue>
                        </ValueTooltip>
                        <ProficiencyCells level={skill.proficiencyLevel} />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Languages */}
            <Card className="ring-1 ring-border">
              <CardContent className="p-3">
                <div className="flex items-center gap-1.5 t-caption">
                  <Languages className="h-3 w-3 text-chart-3" />
                  <span className="text-muted-foreground">Языки:</span>
                  <span>{character.languages}</span>
                </div>
              </CardContent>
            </Card>

            {/* Черты */}
            <Card className="ring-1 ring-border">
              <CardContent className="p-3">
                <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-accent" />
                  Черты
                </h3>
                {getFeatsByIds(character.feats ?? []).length === 0 ? (
                  <p className="t-caption text-muted-foreground">Нет черт</p>
                ) : (
                  <div className="space-y-1">
                    {getFeatsByIds(character.feats ?? []).map((feat) => (
                      <SheetFeatRow
                        key={feat.id}
                        feat={feat}
                        character={character}
                      />
                    ))}
                  </div>
                )}
                {character.favoredTerrain && (
                  <div className="mt-2 rounded border border-chart-2/40 bg-chart-2/10 p-1.5 t-caption">
                    <span className="t-caption uppercase tracking-wider text-muted-foreground">
                      {character.favoredTerrain.startsWith("prey-")
                        ? "Излюбленная добыча:"
                        : "Хозяин местности:"}
                    </span>{" "}
                    <span className="font-medium">
                      {[...TERRAIN_OPTIONS, ...PREY_OPTIONS].find(
                        (t) => t.id === character.favoredTerrain,
                      )?.name ?? character.favoredTerrain}
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Врождённые заклинания: их дают черты, и считать их расход
                игроку удобнее там же, где он видит сами черты. */}
            <InnateSpellsPanel
              characterId={character.id}
              feats={character.feats}
            />
          </div>

          {/* Третий столбец: удары и владения. На стандартном листе они стоят
              отдельной колонкой, а не хвостом под характеристиками: иначе две
              трети листа читаются узкой лентой, а правая половина экрана
              полторы тысячи точек пустует. */}
          <div data-sheet-col="3" className="space-y-3">
            {/* Melee Attacks */}
            <AttackSection
              title="Атаки ближнего боя"
              icon="melee"
              attacks={character.meleeAttacks}
              abilityLabel={meleeAbility.label}
              abilityShort={meleeAbility.short}
              ability={meleeAbility.value}
              proficiency={meleeProficiency}
              level={character.level}
              attackRuneBonus={bonuses.meleeAttack}
              damageRuneBonus={bonuses.meleeDamage}
              elementRune={bonuses.meleeElement}
            />

            {/* Ranged Attacks */}
            <AttackSection
              title="Атаки дальнего боя"
              icon="ranged"
              attacks={character.rangedAttacks}
              abilityLabel="Ловкость"
              abilityShort="лов"
              ability={character.dexterity}
              proficiency={rangedProficiency}
              level={character.level}
              attackRuneBonus={bonuses.rangedAttack}
              damageRuneBonus={bonuses.rangedDamage}
              elementRune={bonuses.rangedElement}
            />

            {/* Weapon Proficiency */}
            <Card className="ring-1 ring-border">
              <CardContent className="p-3">
                <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1">
                  Владение оружием
                </h3>
                <div className="space-y-1">
                  {(character.weaponProficiencies ?? []).map((wp, i) => (
                    <div key={i} className="t-caption flex items-center gap-1">
                      <span className="flex-1 truncate">{wp.name}</span>
                      <span className="text-muted-foreground t-caption">
                        {PROFICIENCY_NAMES[wp.proficiencyLevel]}
                      </span>
                      <ProficiencyCells level={wp.proficiencyLevel} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Armor Proficiency */}
            <Card className="ring-1 ring-border">
              <CardContent className="p-3">
                <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1">
                  Владение бронёй
                </h3>
                <div className="space-y-1">
                  {(character.armorProficiencies ?? []).map((ap, i) => (
                    <div key={i} className="t-caption flex items-center gap-1">
                      <span className="flex-1 truncate">{ap.name}</span>
                      <span className="text-muted-foreground t-caption">
                        {PROFICIENCY_NAMES[ap.proficiencyLevel]}
                      </span>
                      <ProficiencyCells level={ap.proficiencyLevel} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>          </div>
        </div>

        {/* Заклинания и фокусы */}
        <Card className="ring-1 ring-border">
          <CardContent className="p-3 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="t-caption font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                Заклинания и фокусы
              </h3>
              <div className="flex items-center gap-2 t-caption">
                <span className="text-muted-foreground">КС заклинаний:</span>
                <span className="font-bold">{character.spellDc ?? 0}</span>
              </div>
            </div>

            {(Object.keys(character.spellSlots ?? {}).length > 0 ||
              (character.spells ?? []).length > 0) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 t-caption">
                {Object.keys(character.spellSlots ?? {}).length > 0 && (
                  <span className="t-caption uppercase text-muted-foreground">
                    Слоты:
                  </span>
                )}
                {Object.entries(character.spellSlots ?? {})
                  .sort(([a], [b]) => Number(a) - Number(b))
                  .map(([lvl, count]) => (
                    <span key={lvl} className="flex items-center gap-1">
                      <span className="text-muted-foreground">{lvl} ур.:</span>
                      <span className="font-bold">{count}</span>
                    </span>
                  ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="t-caption uppercase text-muted-foreground mb-1">
                  Заклинания
                </div>
                <div className="space-y-1">
                  {(character.spells ?? []).length === 0 && (
                    <div className="t-caption text-muted-foreground">
                      Нет заклинаний
                    </div>
                  )}
                  {(character.spells ?? []).map((id) => (
                    <SheetSpellRow key={id} id={id} kind="spell" />
                  ))}
                </div>
              </div>

              <div>
                <div className="t-caption uppercase text-muted-foreground mb-1">
                  Фокусы
                </div>
                <div className="space-y-1">
                  {(character.focuses ?? []).length === 0 && (
                    <div className="t-caption text-muted-foreground">
                      Нет фокусов
                    </div>
                  )}
                  {(character.focuses ?? []).map((id) => (
                    <SheetSpellRow key={id} id={id} kind="focus" />
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </RollProvider>
  );
}

/**
 * Строка заклинания или фокуса на листе: название видно всегда, по нажатию
 * раскрываются дистанция, область, спасбросок и длительность.
 *
 * Раньше это был просто список названий, и за дистанцией приходилось уходить
 * в справочник — посреди своего хода. Устроено так же, как строка черты.
 */
function SheetSpellRow({ id, kind }: { id: string; kind: "spell" | "focus" }) {
  const [open, setOpen] = useState(false);
  const rich = getRichSpellById(id);
  const legacy = kind === "focus" ? getFocusSpellById(id) : getSpellById(id);
  const name = rich?.name ?? legacy?.name ?? id;

  return (
    <div className="rounded border bg-card/50 transition-colors hover:border-accent">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-1.5 p-1.5 text-left t-caption"
      >
        <Sparkles className="h-3 w-3 shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate">{name}</span>
        {rich && rich.actions && (
          <span
            className="shrink-0 rounded bg-accent/15 px-1 t-caption font-medium text-accent"
            title="Сколько действий занимает"
          >
            {rich.actions}
          </span>
        )}
        {kind === "spell" && (
          <span className="shrink-0 t-caption text-muted-foreground">
            {rich ? (rich.rank === 0 ? "кантрип" : `${rich.rank} круг`) : ""}
          </span>
        )}
        <ChevronDown
          className={`h-3 w-3 shrink-0 text-muted-foreground transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && (
        <div className="border-t border-border/60 px-2 pb-2 pt-1.5">
          {rich ? (
            <SpellDetails spell={rich} compact />
          ) : (
            <p className="t-caption text-muted-foreground">
              {legacy?.description ??
                "Подробностей нет: заклинание выбрано до обновления справочника."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Строка черты на листе: название и тип видны всегда, по нажатию раскрывается
 * что черта делает и как это отражается на числах. Отдельная ссылка ведёт в
 * справочник развития — раньше по всей строке кликали именно туда, и посмотреть
 * действие черты, не уходя с листа, было нельзя.
 */
function SheetFeatRow({
  feat,
  character,
}: {
  feat: Feat;
  character: Pf2eCharacter;
}) {
  const [open, setOpen] = useState(false);
  const numbers = featNumericEffects(feat, character);

  return (
    <div className="rounded border bg-card/50 transition-colors hover:border-accent">
      <div className="flex items-center gap-1.5 p-1.5 t-caption">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="press flex min-w-0 flex-1 items-center gap-1.5 text-left max-sm:min-h-[32px]"
          aria-expanded={open}
        >
          <Sparkles className="h-3 w-3 shrink-0 text-accent" />
          <span className="min-w-0 flex-1 truncate">{feat.name}</span>
          {numbers.length > 0 && (
            <span
              className="shrink-0 rounded bg-accent/15 px-1 t-caption font-medium text-accent"
              title="Меняет числа на листе"
            >
              {numbers.length}
            </span>
          )}
          <span className="shrink-0 t-caption text-muted-foreground">
            {featTypeLabels[feat.type]} · ур. {feat.level}
          </span>
          <ChevronDown
            className={`h-3 w-3 shrink-0 text-muted-foreground transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>
      {open && (
        <div className="border-t border-border/60 px-2 pb-2 pt-1.5">
          <FeatDetails feat={feat} character={character} compact />
          <Link
            href={`/development?feat=${encodeURIComponent(feat.id)}`}
            className="mt-2 inline-block t-caption text-accent underline-offset-2 hover:underline"
          >
            Открыть в справочнике развития
          </Link>
        </div>
      )}
    </div>
  );
}

/**
 * Одно число в строке быстрых значений: подпись сверху, ответ снизу.
 * Отдельным компонентом — чтобы подписи и размеры не разъезжались между
 * шестью ячейками.
 */
function QuickValue({
  label,
  value,
  children,
}: {
  label: string;
  /** Только для подписи под чтение с экрана: само число рисуют дети. */
  value: number;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-14 flex-col" aria-label={`${label}: ${value}`}>
      <span className="t-caption text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
