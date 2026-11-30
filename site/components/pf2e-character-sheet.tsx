"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Swords,
  Crosshair,
  Heart,
  Footprints,
  Languages,
  Sword,
  Sparkles,
  FileDown,
  ArrowUp,
  UserPlus,
  AlertTriangle,
  Cloud,
  CloudOff,
  Zap,
  PawPrint,
  Shield,
  RotateCcw,
  Moon,
  HeartPulse,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import type {
  Pf2eCharacter,
  Pf2eSkill,
  Pf2eAttack,
  CompanionStats,
} from "@/lib/models";
import {
  computeSkillTotal,
  effectiveSpeed,
  getArmorCheckPenalty,
  getProficiencyBonus,
  syncSkillModifiers,
  hasUntrainedImprovisation,
  skillAbilityModifier,
} from "@/lib/models";
import { derivePlayerFeatEffects } from "@/lib/feat-mechanics";
import { FeatEditor } from "@/components/feat-editor";
import { heritagesFor } from "@/lib/ancestries";
import { ANCESTRY_NAMES } from "@/lib/ancestries";
import { getWeaponProficienciesForClass } from "@/lib/weapon-proficiencies";
import { getArmorProficienciesForClass } from "@/lib/armor-proficiencies";
import { InventorReconfigurePanel } from "@/components/inventor-reconfigure-panel";
import { getCharacterProficiencies } from "@/lib/class-proficiencies";
import {
  computeAc,
  coverAcContribution,
  saveBreakdown,
} from "@/lib/combat-calc";
import {
  armorSpeedPenalty,
  effectiveArmorCheckPenalty,
  findArmor,
} from "@/lib/pf2e-armor";
import { formatValidationDetails, MAX_HERO_POINTS } from "@/lib/validation";
import { applyNightRest } from "@/lib/rest";
import {
  dailyResetInnateState,
  loadInnate,
  saveInnate,
} from "@/lib/innate-store";
import { applyHpChange } from "@/lib/dying";
import {
  TREAT_WOUNDS_OPTIONS,
  applyTreatWounds,
  canTreatAgain,
  degreeOfSuccess,
  minutesUntilTreat,
  treatWoundsFormula,
  treatWoundsOptions,
  type DegreeOfSuccess,
} from "@/lib/treat-wounds";

const DEGREE_LABEL: Record<DegreeOfSuccess, string> = {
  criticalSuccess: "Критический успех",
  success: "Успех",
  failure: "Провал",
  criticalFailure: "Критический провал",
};
import { dyingThreshold } from "@/lib/character-conditions";
import { findShield, shieldBlock } from "@/lib/pf2e-shields";
import {
  dailyPreparations,
  loadMagicState,
  saveMagicState,
} from "@/lib/magic-store";
import { ValueTooltip } from "@/components/value-tooltip";
import { ProficiencyCells } from "@/components/proficiency-cells";
import { exportCharacterPdf } from "@/lib/pdf-export";
import { LevelUpWizard } from "@/components/level-up-wizard";
import {
  companionTypes,
  familiarTypes,
  companionAc,
  companionAttackLine,
  companionHp,
} from "@/lib/companion-data";
import { useActiveCharacter } from "@/components/character-provider";
import type { EquipmentBonuses } from "@/lib/combat-stats";
import { getHpBreakdown } from "@/lib/hp-breakdown";
import {
  getPerceptionBreakdown,
  perceptionTotal,
  initiativeTotal,
} from "@/lib/perception-breakdown";
import { getAcBreakdown } from "@/lib/stat-breakdowns";
import {
  getSpellById,
  getFocusSpellById,
  getFocusSpellsByClass,
  getClassTraditions,
  getSpellsByLevelAndTraditions,
} from "@/lib/spells-data";
import { DEITY_ARCHETYPES } from "@/lib/deities-data";
import { CharacterPortraitPicker } from "@/components/character-portrait-picker";
import { PetPortraitPicker } from "@/components/pet-portrait-picker";

const MAX_SPELL_LEVEL = 4;

const PROFICIENCY_OPTIONS = [
  { value: "untrained", label: "Неизучено" },
  { value: "trained", label: "Изучено" },
  { value: "expert", label: "Эксперт" },
  { value: "master", label: "Мастер" },
  { value: "legendary", label: "Легенда" },
] as const;

const ABILITIES = [
  { key: "strength", label: "СИЛ", short: "сил" },
  { key: "dexterity", label: "ЛОВ", short: "лов" },
  { key: "constitution", label: "ТЕЛ", short: "тел" },
  { key: "intelligence", label: "ИНТ", short: "инт" },
  { key: "wisdom", label: "МУД", short: "муд" },
  { key: "charisma", label: "ХАР", short: "хар" },
] as const;

const SAVE_LABELS = {
  fortitude: "Стойкость",
  reflex: "Реакция",
  will: "Воля",
} as const;

const SAVE_KEYS = ["fortitude", "reflex", "will"] as const;

function abilityMod(value: number): number {
  return Math.floor((value - 10) / 2);
}

function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

export function Pf2eCharacterSheet() {
  const [character, setCharacter] = useState<Pf2eCharacter | null>(null);
  const [bonuses, setBonuses] = useState<EquipmentBonuses>({
    ac: 0,
    fortitude: 0,
    reflex: 0,
    will: 0,
    meleeAttack: 0,
    rangedAttack: 0,
    meleeDamage: 0,
    rangedDamage: 0,
  });
  const [loaded, setLoaded] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [levelUpOpen, setLevelUpOpen] = useState(false);
  const setupOpenedFor = useRef<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmResetLevels, setConfirmResetLevels] = useState(false);
  const [newSpell, setNewSpell] = useState("");
  const [newFocus, setNewFocus] = useState("");
  const [confirmActionLoading, setConfirmActionLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">(
    "saved",
  );
  const dirtyRef = useRef(false);
  const saveSeqRef = useRef(0);
  const { activeCharacter } = useActiveCharacter();
  const router = useRouter();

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
        const { _equipmentBonuses, ...charData } = data;
        if (charData.skills) {
          // Модификаторы навыков — по актуальным характеристикам, с учётом
          // Импровизации без обучения.
          charData.skills = syncSkillModifiers(charData);
        }
        if (
          !charData.weaponProficiencies ||
          charData.weaponProficiencies.length === 0
        ) {
          charData.weaponProficiencies = getWeaponProficienciesForClass(
            charData.characterClass,
            charData.level,
            charData.classChoices,
            charData.feats,
            charData.featChoices,
          );
        }
        if (
          !charData.armorProficiencies ||
          charData.armorProficiencies.length === 0
        ) {
          charData.armorProficiencies = getArmorProficienciesForClass(
            charData.characterClass,
            charData.level,
            charData.classChoices,
            charData.feats,
          );
        }
        setCharacter(charData);
        if (
          charData.level === 0 &&
          new URLSearchParams(window.location.search).get("setup") === "1" &&
          setupOpenedFor.current !== charData.id
        ) {
          setupOpenedFor.current = charData.id;
          setLevelUpOpen(true);
        }
        setBonuses(
          _equipmentBonuses ?? {
            ac: 0,
            fortitude: 0,
            reflex: 0,
            will: 0,
            meleeAttack: 0,
            rangedAttack: 0,
            meleeDamage: 0,
            rangedDamage: 0,
          },
        );
        setLoaded(true);
      })
      .catch(() => {
        setLoaded(true);
      });
  }, [refreshCounter, activeCharacter]);

  const updateField = useCallback(
    <K extends keyof Pf2eCharacter>(key: K, value: Pf2eCharacter[K]) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        dirtyRef.current = true;
        return { ...prev, [key]: value };
      });
    },
    [],
  );

  /* --- Щит: твёрдость, ОЗ и блок --- */
  const shield = findShield(character?.shield);
  const shieldHp = character?.shieldHp ?? shield?.hp ?? 0;
  const shieldBroken = shield ? shieldHp <= shield.brokenThreshold : false;
  const [blockDamage, setBlockDamage] = useState(0);

  /**
   * Блок щитом: твёрдость гасит часть урона, остаток получают и боец, и щит —
   * каждый целиком, а не пополам. На пороге поломки щит перестаёт давать КД.
   */
  const blockWithShield = useCallback(() => {
    if (!shield) return;
    const result = shieldBlock(shield, blockDamage, shieldHp);
    setCharacter((prev) => {
      if (!prev) return prev;
      dirtyRef.current = true;
      // Урон сквозь щит может свалить с ног: следствия те же, что у любого
      // падения до нуля хитов.
      const health = applyHpChange(
        {
          hpCurrent: prev.hpCurrent ?? 0,
          dying: prev.dying ?? 0,
          wounded: prev.wounded ?? 0,
        },
        (prev.hpCurrent ?? 0) - result.damageTaken,
        { deathAt: dyingThreshold(prev.feats, 0) },
      );
      if (health.notes.length > 0) toast.info(health.notes.join(". "));
      return {
        ...prev,
        shieldHp: result.shieldHp,
        hpCurrent: health.hpCurrent,
        dying: health.dying,
        wounded: health.wounded,
      };
    });
    toast.success(
      `Щит принял ${result.prevented}, вы получили ${result.damageTaken}` +
        (result.destroyed
          ? ". Щит уничтожен"
          : result.broken
            ? ". Щит сломан"
            : ""),
    );
    setBlockDamage(0);
  }, [shield, shieldHp, blockDamage]);

  /**
   * Ночной отдых: хиты по формуле «модификатор Телосложения × уровень» (не
   * меньше уровня), умирание снимается, «Ранен» уходит, если персонаж дошёл до
   * полных хитов. Раньше игрок считал это в уме и вписывал руками.
   */
  const nightRest = useCallback(() => {
    setCharacter((prev) => {
      if (!prev) return prev;
      const result = applyNightRest({
        level: prev.level,
        constitution: prev.constitution,
        hpCurrent: prev.hpCurrent ?? prev.hpMax ?? 0,
        hpMax: prev.hpMax ?? 0,
        hpTemp: prev.hpTemp ?? 0,
        dying: prev.dying ?? 0,
        wounded: prev.wounded ?? 0,
        feats: prev.feats,
      });
      dirtyRef.current = true;
      // Ночь — это и ежедневная подготовка: ячейки и фокус возвращаются.
      const magic = loadMagicState(prev.id);
      if (magic) saveMagicState(dailyPreparations(magic));
      // И врождённые заклинания от черт: они лежат в своём хранилище, потому
      // что их даёт народ, а не класс, но возвращаются той же ночью.
      const innate = loadInnate(prev.id);
      if (innate) saveInnate(dailyResetInnateState(innate));
      const healed =
        result.healed > 0
          ? `восстановлено ${result.healed} хитов`
          : "хиты уже полные";
      toast.success(
        magic ? `Отдых: ${healed}, заклинания восстановлены` : `Отдых: ${healed}`,
      );
      return {
        ...prev,
        hpCurrent: result.hpCurrent,
        hpTemp: result.hpTemp,
        dying: result.dying,
        wounded: result.wounded,
      };
    });
  }, []);

  /**
   * Текущие хиты меняются не в одиночку.
   *
   * Ноль хитов — это «без сознания» и «Умирает», причём начальное значение
   * поднимается уже полученным «Ранен»; а подъём с нуля снимает «Умирает» и
   * добавляет единицу к «Ранен». Раньше поле хитов было просто числом: игрок
   * доводил себя до нуля и оставался бодрым, а «Ранен» не рос никогда.
   */
  const updateHpCurrent = useCallback((value: number) => {
    setCharacter((prev) => {
      if (!prev) return prev;
      const deathAt = dyingThreshold(prev.feats, 0);
      const result = applyHpChange(
        {
          hpCurrent: prev.hpCurrent ?? prev.hpMax ?? 0,
          dying: prev.dying ?? 0,
          wounded: prev.wounded ?? 0,
        },
        value,
        { deathAt },
      );
      if (result.notes.length > 0) {
        const message = result.notes.join(". ");
        if (result.dead) toast.error(message);
        else toast.info(message);
      }
      dirtyRef.current = true;
      return {
        ...prev,
        hpCurrent: result.hpCurrent,
        dying: result.dying,
        wounded: result.wounded,
      };
    });
  }, []);

  /* --- Лечение ранений: занятие Медицины --- */
  const medicine = character?.skills?.find((sk) => sk.name === "Медицина");
  const medicineRank = medicine?.proficiencyLevel ?? "untrained";
  const medicineMod = medicine?.total ?? 0;
  const treatOptions = treatWoundsOptions(medicineRank);
  const [treatDc, setTreatDc] = useState(15);
  const [treatHour, setTreatHour] = useState(false);

  /**
   * Одно занятие «Лечение ранений»: бросок Медицины против выбранного КС,
   * кости к8 по степени успеха, снятие «Ранен» при успехе и час
   * невосприимчивости. Раньше этого в приложении не было вовсе — партия
   * лечилась между боями в уме.
   */
  const treatWounds = useCallback(() => {
    setCharacter((prev) => {
      if (!prev) return prev;
      const medicineMod = prev.skills?.find((skill) => skill.name === "Медицина")?.total ?? 0;
      const option =
        TREAT_WOUNDS_OPTIONS.find((o) => o.dc === treatDc) ??
        TREAT_WOUNDS_OPTIONS[0];
      if (!canTreatAgain(prev.treatWoundsAt)) {
        toast.error(
          `Цель ещё невосприимчива: ${minutesUntilTreat(prev.treatWoundsAt)} мин до следующего лечения`,
        );
        return prev;
      }
      const natural = 1 + Math.floor(Math.random() * 20);
      const total = natural + medicineMod;
      const degree = degreeOfSuccess(total, option.dc, natural);
      const formula = treatWoundsFormula(degree, option.bonus, treatHour);
      let dice = 0;
      for (let i = 0; i < formula.dice; i++) {
        dice += 1 + Math.floor(Math.random() * 8);
      }
      const result = applyTreatWounds(
        {
          hpCurrent: prev.hpCurrent ?? prev.hpMax ?? 0,
          hpMax: prev.hpMax ?? 0,
          wounded: prev.wounded ?? 0,
        },
        degree,
        dice,
        option.bonus,
        treatHour,
      );
      dirtyRef.current = true;
      const roll = `Медицина ${natural}${medicineMod >= 0 ? "+" : ""}${medicineMod} = ${total} против КС ${option.dc}`;
      if (result.damage > 0) {
        toast.error(`${roll}. Критический провал: ${result.damage} урона`);
      } else if (result.healed > 0) {
        toast.success(
          `${roll}. ${DEGREE_LABEL[degree]}: +${result.healed} ОЗ (${formula.text})` +
            ((prev.wounded ?? 0) > 0 ? ", «Ранен» снято" : ""),
        );
      } else {
        toast.info(`${roll}. ${DEGREE_LABEL[degree]}: без эффекта`);
      }
      return {
        ...prev,
        hpCurrent: result.hpCurrent,
        wounded: result.wounded,
        treatWoundsAt: new Date().toISOString(),
      };
    });
  }, [treatDc, treatHour]);

  const updateNumeric = useCallback(
    (key: keyof Pf2eCharacter, value: number) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        dirtyRef.current = true;
        const next = { ...prev, [key]: value };
        // При смене характеристики пересчитываем модификаторы навыков, чтобы
        // каждый навык отражал свой модификатор, а не устаревшее значение.
        const ABILITY_KEYS: (keyof Pf2eCharacter)[] = [
          "strength",
          "dexterity",
          "constitution",
          "intelligence",
          "wisdom",
          "charisma",
        ];
        if (ABILITY_KEYS.includes(key)) {
          next.skills = syncSkillModifiers(next);
        }
        return next;
      });
    },
    [],
  );

  const updateCompanionStats = useCallback(
    (
      key: "companionStats" | "familiarStats",
      field: keyof CompanionStats,
      // Портрет может сбрасываться в null — «подбирать по виду».
      value: string | number | null,
    ) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        dirtyRef.current = true;
        const current = prev[key] ?? {
          name: "",
          hp: 0,
          ac: 0,
          speed: 0,
          attack: "",
        };
        return {
          ...prev,
          [key]: { ...current, [field]: value } as CompanionStats,
        };
      });
    },
    [],
  );

  const updateAttack = useCallback(
    (
      type: "meleeAttacks" | "rangedAttacks",
      index: number,
      field: keyof Pf2eAttack,
      value: string | number,
    ) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        dirtyRef.current = true;
        const attacks = [...prev[type]];
        attacks[index] = { ...attacks[index], [field]: value };
        return { ...prev, [type]: attacks };
      });
    },
    [],
  );

  const updateSkill = useCallback(
    (index: number, field: keyof Pf2eSkill, value: string | number) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        dirtyRef.current = true;
        const skills = [...prev.skills];
        const skill = { ...skills[index], [field]: value };
        if (field !== "name") {
          skill.ability = skillAbilityModifier(prev, skill.name);
          skill.total = computeSkillTotal(
            prev.level,
            skill,
            hasUntrainedImprovisation(prev),
            prev.armorCheckPenalty ?? 0,
          );
        }
        skills[index] = skill;
        return { ...prev, skills };
      });
    },
    [],
  );

  const updateWeaponProficiency = useCallback(
    (index: number, field: "name" | "proficiencyLevel", value: string) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        dirtyRef.current = true;
        const base = prev.weaponProficiencies?.length
          ? prev.weaponProficiencies
          : getWeaponProficienciesForClass(
              prev.characterClass,
              prev.level,
              prev.classChoices,
              prev.feats,
              prev.featChoices,
            );
        const list = [...base];
        list[index] = { ...list[index], [field]: value };
        return { ...prev, weaponProficiencies: list };
      });
    },
    [],
  );

  const updateArmorProficiency = useCallback(
    (index: number, field: "name" | "proficiencyLevel", value: string) => {
      setCharacter((prev) => {
        if (!prev) return prev;
        dirtyRef.current = true;
        const base = prev.armorProficiencies?.length
          ? prev.armorProficiencies
          : getArmorProficienciesForClass(
              prev.characterClass,
              prev.level,
              prev.classChoices,
            );
        const list = [...base];
        list[index] = { ...list[index], [field]: value };
        return { ...prev, armorProficiencies: list };
      });
    },
    [],
  );

  const updateArmorCheckPenalty = useCallback((value: number) => {
    setCharacter((prev) => {
      if (!prev) return prev;
      dirtyRef.current = true;
      const armorCheckPenalty = Math.max(0, value);
      const next = { ...prev, armorCheckPenalty };
      next.skills = syncSkillModifiers(next);
      return next;
    });
  }, []);

  const updateSpellSlot = useCallback((level: number, value: number) => {
    setCharacter((prev) => {
      if (!prev) return prev;
      dirtyRef.current = true;
      const slots = { ...(prev.spellSlots ?? {}) };
      const clean = Math.max(0, value || 0);
      if (clean === 0) {
        delete slots[String(level)];
      } else {
        slots[String(level)] = clean;
      }
      return { ...prev, spellSlots: slots };
    });
  }, []);

  const addSpell = useCallback((id: string) => {
    setCharacter((prev) => {
      if (!prev || (prev.spells ?? []).includes(id)) return prev;
      dirtyRef.current = true;
      return { ...prev, spells: [...(prev.spells ?? []), id] };
    });
  }, []);

  const removeSpell = useCallback((id: string) => {
    setCharacter((prev) => {
      if (!prev) return prev;
      dirtyRef.current = true;
      return { ...prev, spells: (prev.spells ?? []).filter((s) => s !== id) };
    });
  }, []);

  const addFocus = useCallback((id: string) => {
    setCharacter((prev) => {
      if (!prev || (prev.focuses ?? []).includes(id)) return prev;
      dirtyRef.current = true;
      return { ...prev, focuses: [...(prev.focuses ?? []), id] };
    });
  }, []);

  /**
   * Добавление и удаление черты. Часть чисел листа накоплена в полях
   * featHpBonus и featSpeedBonus — их выставлял мастер повышения по мере
   * взятия черт. Поэтому правка списка черт руками должна двигать и эти поля,
   * и сами хиты со скоростью, иначе удалённая «Крепость» продолжала бы
   * держать чужие хиты. Двигаем разницей, а не пересчётом с нуля: так
   * сохраняются прочие ручные прибавки.
   */
  const applyFeatChange = useCallback(
    (transform: (feats: string[]) => string[]) => {
    setCharacter((prev) => {
      if (!prev) return prev;
      const nextFeats = transform(prev.feats ?? []);
      if (nextFeats.length === (prev.feats ?? []).length &&
          nextFeats.every((f, i) => f === (prev.feats ?? [])[i])) {
        return prev;
      }
      dirtyRef.current = true;

      const before = derivePlayerFeatEffects(prev.feats);
      const after = derivePlayerFeatEffects(nextFeats);
      const level = Math.max(0, prev.level);

      const hpDelta = (after.hpPerLevel - before.hpPerLevel) * level;
      const speedDelta = after.speedFlat - before.speedFlat;

      const next: Pf2eCharacter = {
        ...prev,
        feats: nextFeats,
        featHpBonus: after.hpPerLevel,
        featSpeedBonus: after.speedFlat,
        hpMax: Math.max(1, (prev.hpMax ?? 0) + hpDelta),
        hpCurrent: Math.max(
          0,
          Math.min(
            Math.max(1, (prev.hpMax ?? 0) + hpDelta),
            (prev.hpCurrent ?? prev.hpMax ?? 0) + Math.max(0, hpDelta)
          )
        ),
        speed: Math.max(0, (prev.speed ?? 0) + speedDelta),
      };
      // Постоянные бонусы черт к навыкам входят в итог навыка.
      next.skills = syncSkillModifiers(next);
      return next;
    });
    },
    []
  );

  const addFeat = useCallback(
    (id: string) => {
      applyFeatChange((feats) => (feats.includes(id) ? feats : [...feats, id]));
    },
    [applyFeatChange]
  );

  const removeFeat = useCallback(
    (id: string) => {
      applyFeatChange((feats) => feats.filter((f) => f !== id));
    },
    [applyFeatChange]
  );

  const removeFocus = useCallback((id: string) => {
    setCharacter((prev) => {
      if (!prev) return prev;
      dirtyRef.current = true;
      return { ...prev, focuses: (prev.focuses ?? []).filter((f) => f !== id) };
    });
  }, []);

  // Debounced auto-save
  useEffect(() => {
    if (!loaded || !character || !dirtyRef.current) return;
    setSaveStatus("unsaved");
    const currentSeq = ++saveSeqRef.current;
    const timer = setTimeout(async () => {
      dirtyRef.current = false;
      setSaveStatus("saving");
      try {
        const params = activeCharacter
          ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
          : "";
        const res = await fetch(`/api/character${params}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(character),
        });
        if (!res.ok) {
          const err = await res.json();
          const detailMessage = formatValidationDetails(err.details);
          throw new Error(detailMessage || err.error || "Ошибка сохранения");
        }
        if (saveSeqRef.current !== currentSeq) return;
        const updated = await res.json();
        setCharacter(updated);
        setSaveStatus("saved");
      } catch (e) {
        if (saveSeqRef.current !== currentSeq) return;
        dirtyRef.current = true;
        setSaveStatus("unsaved");
        toast.error(e instanceof Error ? e.message : "Ошибка сохранения");
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [character, loaded, activeCharacter]);

  const handleReset = useCallback(async () => {
    setConfirmActionLoading(true);
    const id = toast.loading("Создаём нового персонажа...");

    try {
      const res = await fetch("/api/character/reset", { method: "POST" });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания");
      }

      const newChar = await res.json();
      setCharacter(newChar);
      toast.success("Новый персонаж создан", { id });
      setConfirmReset(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка создания", { id });
    } finally {
      setConfirmActionLoading(false);
    }
  }, []);

  const characterId = character?.id;
  const handleResetLevels = useCallback(async () => {
    setConfirmActionLoading(true);
    const id = toast.loading("Сбрасываем уровни...");

    try {
      const charId = characterId ? encodeURIComponent(characterId) : "";
      const params = charId ? `?characterId=${charId}` : "";
      const res = await fetch(`/api/character/reset-levels${params}`, {
        method: "POST",
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка сброса уровней");
      }

      const resetChar = await res.json();
      setCharacter(resetChar);
      toast.success("Уровни сброшены", { id });
      setConfirmResetLevels(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка сброса уровней", {
        id,
      });
    } finally {
      setConfirmActionLoading(false);
    }
  }, [characterId]);

  if (!loaded) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-8">
            <div className="h-6 bg-muted rounded animate-pulse" />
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
          <Button onClick={() => router.push("/characters")}>
            Создать персонажа
          </Button>
        </CardContent>
      </Card>
    );
  }

  const weaponProfs = character.weaponProficiencies?.length
    ? character.weaponProficiencies
    : getWeaponProficienciesForClass(
        character.characterClass,
        character.level,
        character.classChoices,
        character.feats,
        character.featChoices,
      );

  const armorProfs = character.armorProficiencies?.length
    ? character.armorProficiencies
    : getArmorProficienciesForClass(
        character.characterClass,
        character.level,
        character.classChoices,
        character.feats,
      );

  const classProfs = getCharacterProficiencies(character);

  const rankLabel = (rank: string): string =>
    PROFICIENCY_OPTIONS.find((o) => o.value === rank)?.label ?? rank;

  // Броня из таблицы Core Rulebook сама задаёт штраф проверки — руками его
  // тогда не вводят.
  const armorPenaltyFromTable = findArmor(character.armorType ?? "") !== null;

  const characterLevel = character.level;
  const maxSpellLevel = Math.min(characterLevel, MAX_SPELL_LEVEL);
  const traditions = getClassTraditions(character.characterClass);
  const availableSpells: { id: string; name: string; level: number }[] = [];
  for (let lvl = 1; lvl <= maxSpellLevel; lvl++) {
    for (const s of getSpellsByLevelAndTraditions(lvl, traditions)) {
      if (!(character.spells ?? []).includes(s.id)) {
        availableSpells.push({ id: s.id, name: s.name, level: s.level });
      }
    }
  }
  availableSpells.sort(
    (a, b) => a.level - b.level || a.name.localeCompare(b.name),
  );

  const availableFocusSpells = getFocusSpellsByClass(
    character.characterClass.toLowerCase(),
  ).filter((f) => !(character.focuses ?? []).includes(f.id));

  const spellLevels = Array.from(
    new Set(
      (character.spells ?? [])
        .map((id) => getSpellById(id)?.level)
        .filter((l): l is number => typeof l === "number"),
    ),
  ).sort((a, b) => a - b);

  const companionType = character.companion
    ? companionTypes.find((c) => c.id === character.companion)
    : undefined;
  const familiarType = character.familiar
    ? familiarTypes.find((f) => f.id === character.familiar)
    : undefined;

  const companionStats: CompanionStats | undefined =
    character.companionStats ??
    (companionType
      ? {
          name: companionType.name,
          // ОЗ и КД спутника — не свойство вида, а производные от уровня
          // хозяина: книга задаёт только родовые ОЗ и характеристики.
          hp: companionHp(companionType, character.level),
          ac: companionAc(companionType, character.level),
          speed: companionType.speedFeet,
          attack: companionType.attacks
            .map((a) => companionAttackLine(companionType, a, character.level))
            .join(", "),
        }
      : undefined);

  const familiarStats: CompanionStats | undefined =
    character.familiarStats ??
    (familiarType
      ? { name: familiarType.name, hp: 0, ac: 0, speed: 0, attack: "" }
      : undefined);

  return (
    <div className="space-y-3 max-w-5xl xl:max-w-[100rem] mx-auto">
      {/* «Перенастройка» изобретателя: смена модификации инновации в свободное
          время. Стоит в редактировании, а не на боевом экране, потому что это
          дело между приключениями. */}
      <InventorReconfigurePanel
        character={character}
        onChange={(choices) => updateField("classChoices", choices)}
      />

      {/* Action buttons */}
      <div className="flex justify-end gap-3 flex-wrap items-center">
        <Button
          variant="outline"
          onClick={() => exportCharacterPdf(character)}
          size="lg"
          className="max-sm:flex-1"
        >
          <FileDown className="h-4 w-4 mr-2" />
          Экспорт в PDF
        </Button>
        <Button
          variant="outline"
          onClick={() => setConfirmReset(true)}
          size="lg"
          className="max-sm:flex-1"
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Новый персонаж
        </Button>
        <Button
          variant="outline"
          onClick={() => setConfirmResetLevels(true)}
          disabled={character.level === 0}
          size="lg"
          className="max-sm:flex-1"
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Сбросить уровни
        </Button>
        <Button
          onClick={() => setLevelUpOpen(true)}
          disabled={character.level >= 20}
          size="lg"
          className="max-sm:flex-1 bg-accent hover:bg-accent"
        >
          <ArrowUp className="h-4 w-4 mr-2" />
          {character.level === 0 ? "Подготовить первый уровень" : "Повысить уровень"}
        </Button>
        <div className="flex items-center gap-2 t-caption text-muted-foreground">
          {saveStatus === "saving" ? (
            <>
              <Cloud className="h-4 w-4 text-chart-3 animate-pulse" />
              <span className="text-chart-3">Сохранение...</span>
            </>
          ) : saveStatus === "unsaved" ? (
            <>
              <CloudOff className="h-4 w-4 text-accent" />
              <span className="text-accent">Не сохранено</span>
            </>
          ) : (
            <>
              <Cloud className="h-4 w-4 text-primary" />
              <span className="text-primary">Сохранено</span>
            </>
          )}
        </div>
      </div>

      {/* Header */}
      <Card className="ring-1 ring-border">
        <CardContent className="p-4">
          {/* Лицо персонажа: по умолчанию подбирается по расе и классу,
              выбранное едет с персонажем на другие устройства. */}
          <div className="mb-3">
            <CharacterPortraitPicker
              character={character}
              onChange={(portrait) => updateField("portrait", portrait)}
            />
          </div>

          <div className="flex items-start gap-3 mb-3">
            <div className="grid flex-1 gap-x-4 gap-y-1.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Имя
                </label>
                <Input
                  value={character.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className="h-7 t-body"
                />
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Игрок
                </label>
                <Input
                  value={character.playerName}
                  onChange={(e) => updateField("playerName", e.target.value)}
                  className="h-7 t-body"
                />
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Народ
                </label>
                <select
                  value={character.heritage}
                  onChange={(e) => updateField("heritage", e.target.value)}
                  className="h-7 w-full rounded-md border border-input bg-background px-2 t-body"
                >
                  {/* Значение персонажа, заведённого по старой схеме, может
                      не входить в список народов — показываем его, чтобы не
                      подменить молча. */}
                  {!ANCESTRY_NAMES.includes(
                    character.heritage as (typeof ANCESTRY_NAMES)[number],
                  ) &&
                    character.heritage && (
                      <option value={character.heritage}>
                        {character.heritage} (наследие, не народ)
                      </option>
                    )}
                  {ANCESTRY_NAMES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Пол
                </label>
                <select
                  value={character.gender ?? ""}
                  onChange={(e) =>
                    updateField(
                      "gender",
                      (e.target.value || undefined) as
                        | "male"
                        | "female"
                        | undefined,
                    )
                  }
                  className="h-7 w-full rounded-md border border-input bg-background px-2 t-body"
                  title="На правила не влияет: задаёт лицо по умолчанию"
                >
                  <option value="">Не указан</option>
                  <option value="male">Мужской</option>
                  <option value="female">Женский</option>
                </select>
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Наследие
                </label>
                <select
                  value={character.versatileHeritage ?? ""}
                  onChange={(e) =>
                    updateField("versatileHeritage", e.target.value)
                  }
                  className="h-7 w-full rounded-md border border-input bg-background px-2 t-body"
                >
                  <option value="">Без наследия</option>
                  {heritagesFor(character.heritage).map((h) => (
                    <option key={h.name} value={h.name}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Предыстория
                </label>
                <Input
                  value={character.background}
                  onChange={(e) => updateField("background", e.target.value)}
                  className="h-7 t-body"
                />
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Класс
                </label>
                <Input
                  value={character.characterClass}
                  onChange={(e) =>
                    updateField("characterClass", e.target.value)
                  }
                  className="h-7 t-body"
                />
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Размер
                </label>
                <Input
                  value={character.size}
                  onChange={(e) => updateField("size", e.target.value)}
                  className="h-7 t-body"
                />
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Мировоззрение
                </label>
                <Input
                  value={character.alignment}
                  onChange={(e) => updateField("alignment", e.target.value)}
                  className="h-7 t-body"
                />
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Черты
                </label>
                <Input
                  value={character.traits}
                  onChange={(e) => updateField("traits", e.target.value)}
                  className="h-7 t-body"
                />
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Божество
                </label>
                {/*
                  Поле остаётся свободным: имя божества у каждого мира своё.
                  Но подсказка перечисляет наши архетипы, и если игрок выберет
                  из неё, требования черт («доброе или злое божество»,
                  «повреждающий источник») можно проверить по листу, а не
                  только написать словами.
                */}
                <Input
                  list="deity-archetypes"
                  value={character.deity}
                  onChange={(e) => updateField("deity", e.target.value)}
                  className="h-7 t-body"
                />
                <datalist id="deity-archetypes">
                  {DEITY_ARCHETYPES.map((d) => (
                    <option key={d.slug} value={d.name}>
                      {d.portfolio}
                    </option>
                  ))}
                </datalist>
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Уровень
                </label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={character.level}
                  onChange={(e) =>
                    updateNumeric(
                      "level",
                      Math.max(1, Math.min(20, parseInt(e.target.value) || 1)),
                    )
                  }
                  className="h-7 t-body hide-number-spinner"
                />
              </div>
              <div>
                <label className="t-caption font-medium text-muted-foreground uppercase">
                  Очки героя
                </label>
                <Input
                  type="number"
                  min={0}
                  max={MAX_HERO_POINTS}
                  value={character.heroPoints}
                  onChange={(e) =>
                    updateNumeric(
                      "heroPoints",
                      Math.max(
                        0,
                        Math.min(MAX_HERO_POINTS, parseInt(e.target.value) || 0),
                      ),
                    )
                  }
                  className="h-7 t-body hide-number-spinner"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>


      {/* Две колонки листа — те же, что и в просмотре: слева всё, что
          описывает персонажа числами, справа навыки. Раньше три карты стояли
          сверху во всю ширину, и таблица навыков начиналась ниже сгиба. */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Левый столбец: характеристики, защита, здоровье, скорость и атаки. */}
        <div className="space-y-3">
        {/* Характеристики, КД со спасбросками и здоровье. На телефоне идут
            подряд, на планшете — тремя картами в ряд, а от средней ширины
            уезжают в левый столбец и встают друг под друга: справа в это
            время стоят навыки, ради которых лист и открывают. */}
        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 gap-3">
          {/* Left column: Abilities */}
          <Card className="ring-1 ring-border">
            <CardContent className="p-3 space-y-2">
              <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1">
                Характеристики
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {ABILITIES.map((a) => {
                  const value = character[a.key as keyof Pf2eCharacter] as number;
                  const mod = abilityMod(value);
                  return (
                    <div
                      key={a.key}
                      className="flex items-center gap-1.5 rounded border p-1.5 bg-card/50"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-accent bg-accent/10 t-body font-bold text-foreground">
                        {mod >= 0 ? `+${mod}` : mod}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="t-caption font-medium text-muted-foreground uppercase">
                          {a.label}
                        </div>
                        <Input
                          type="number"
                          min={1}
                          max={30}
                          value={value}
                          className="h-6 p-0 text-center t-caption font-bold border-0 bg-transparent hide-number-spinner"
                          onChange={(e) =>
                            updateNumeric(
                              a.key as keyof Pf2eCharacter,
                              Math.max(
                                1,
                                Math.min(30, parseInt(e.target.value) || 1),
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="t-caption font-medium text-muted-foreground">
                  КС класса
                </span>
                <ValueTooltip
                  formula="10 + владение по таблице класса + атрибут"
                  lines={[
                    {
                      label: `Владение (${rankLabel(classProfs.classDc)})`,
                      value: `+${getProficiencyBonus(character.level, classProfs.classDc)}`,
                    },
                  ]}
                  total={String(character.classDc)}
                >
                  <Input
                    type="number"
                    min={0}
                    value={character.classDc}
                    className="h-7 w-16 text-center t-body font-bold hide-number-spinner"
                    onChange={(e) =>
                      updateNumeric(
                        "classDc",
                        Math.max(0, parseInt(e.target.value) || 0),
                      )
                    }
                  />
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
              {/* AC circle */}
              <div className="flex items-start gap-3 mb-2">
                <div className="flex flex-col items-center">
                  <ValueTooltip {...getAcBreakdown(character, bonuses.ac)}>
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-primary bg-primary/10 text-lg font-bold text-primary">
                      {computeAc(character, bonuses.ac)}
                    </div>
                  </ValueTooltip>
                  <span className="t-caption text-muted-foreground mt-0.5">
                    КД
                  </span>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-x-3 gap-y-1">
                  <div className="flex items-center gap-1">
                    <span className="t-caption text-muted-foreground w-8">
                      База
                    </span>
                    <Input
                      type="number"
                      min={0}
                      value={character.acBase}
                      onChange={(e) =>
                        updateNumeric(
                          "acBase",
                          Math.max(0, parseInt(e.target.value) || 0),
                        )
                      }
                      className="h-6 w-12 t-caption text-center hide-number-spinner"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="t-caption text-muted-foreground w-10">
                      Доспех
                    </span>
                    <Input
                      type="number"
                      min={0}
                      value={character.acArmor}
                      onChange={(e) =>
                        updateNumeric(
                          "acArmor",
                          Math.max(0, parseInt(e.target.value) || 0),
                        )
                      }
                      className="h-6 w-12 t-caption text-center hide-number-spinner"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="t-caption text-muted-foreground w-8">
                      Щит
                    </span>
                    <Input
                      type="number"
                      min={0}
                      value={character.acShield}
                      onChange={(e) =>
                        updateNumeric(
                          "acShield",
                          Math.max(0, parseInt(e.target.value) || 0),
                        )
                      }
                      className="h-6 w-12 t-caption text-center hide-number-spinner"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="t-caption text-muted-foreground w-8">
                      Бонус
                    </span>
                    <Input
                      type="number"
                      value={character.acBonus}
                      onChange={(e) =>
                        updateNumeric("acBonus", parseInt(e.target.value) || 0)
                      }
                      className="h-6 w-12 t-caption text-center hide-number-spinner"
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1 mb-1">
                <div>
                  <label className="t-caption text-muted-foreground">
                    Тип доспеха
                  </label>
                  <Input
                    value={character.armorType}
                    onChange={(e) => updateField("armorType", e.target.value)}
                    className="h-7 t-caption"
                  />
                </div>
                <div>
                  <label className="t-caption text-muted-foreground">Щит</label>
                  <Input
                    value={character.shield}
                    onChange={(e) => updateField("shield", e.target.value)}
                    className="h-7 t-caption"
                  />
                </div>
                {/* «Поднять щит» — отдельное действие, и без него бонус к КД не
                    действует. Кнопка нужна и для щита не из таблицы: иначе
                    «Крышка от бочки» не защищала бы никогда. */}
                {character.shield || (character.acShield ?? 0) > 0 ? (
                  <div className="col-span-2 flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={character.shieldRaised ? "default" : "outline"}
                      aria-pressed={character.shieldRaised ? true : false}
                      aria-label="Поднять щит"
                      onClick={() =>
                        updateField("shieldRaised", !character.shieldRaised)
                      }
                    >
                      <Shield className="mr-1.5 h-4 w-4" />
                      {character.shieldRaised ? "Щит поднят" : "Поднять щит"}
                    </Button>
                    <span className="t-caption text-muted-foreground">
                      {character.shieldRaised
                        ? `+${character.acShield ?? 0} к КД до начала вашего следующего хода`
                        : "Пока щит не поднят, бонус к КД не считается"}
                    </span>
                  </div>
                ) : null}
                {/* «Укрыться» — тоже действие: +2 к КД, а с поднятым башенным
                    щитом +4. Кнопка стоит рядом со щитом, потому что вместе они
                    и работают. */}
                <div className="col-span-2 flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={character.takingCover ? "default" : "outline"}
                    aria-pressed={character.takingCover ? true : false}
                    aria-label="Укрыться"
                    onClick={() =>
                      updateField("takingCover", !character.takingCover)
                    }
                  >
                    {character.takingCover ? "В укрытии" : "Укрыться"}
                  </Button>
                  <span className="t-caption text-muted-foreground">
                    {character.takingCover
                      ? `+${coverAcContribution(character)} к КД, пока вы за укрытием`
                      : "Прижаться к стене или нырнуть за препятствие: +2 к КД"}
                  </span>
                </div>
                {shield ? (
                  <div className="col-span-2 rounded border bg-card/50 p-1.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 t-caption text-muted-foreground">
                      <span>Твёрдость {shield.hardness}</span>
                      <span data-testid="shield-hp">
                        ОЗ {shieldHp} / {shield.hp}
                      </span>
                      <span>Порог {shield.brokenThreshold}</span>
                      {shieldBroken ? (
                        <span className="font-semibold text-destructive">
                          {shieldHp === 0 ? "уничтожен" : "сломан — КД не даёт"}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Input
                        type="number"
                        min={0}
                        value={blockDamage}
                        aria-label="Урон по щиту"
                        onChange={(e) =>
                          setBlockDamage(Math.max(0, parseInt(e.target.value) || 0))
                        }
                        className="h-7 w-20 t-caption text-center hide-number-spinner"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label="Блок щитом"
                        onClick={blockWithShield}
                      >
                        <Shield className="mr-1.5 h-4 w-4" />
                        Блок щитом
                      </Button>
                      {shieldHp < shield.hp ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label="Починить щит"
                          onClick={() => updateNumeric("shieldHp", shield.hp)}
                        >
                          Починить
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                <div>
                  <label className="t-caption text-muted-foreground">
                    Штраф брони
                  </label>
                  {armorPenaltyFromTable ? (
                    // Броня есть в таблице — штраф выводится из неё и Силы,
                    // руками его не задают.
                    <div
                      className="flex h-7 items-center rounded-md border border-input bg-muted/40 px-2 t-caption text-muted-foreground"
                      title={`Из брони «${character.armorType}» при Силе ${character.strength}`}
                    >
                      −{effectiveArmorCheckPenalty(
                        character.armorType ?? "",
                        character.strength,
                        character.armorCheckPenalty ?? 0
                      )}
                    </div>
                  ) : (
                    <Input
                      type="number"
                      min={0}
                      value={character.armorCheckPenalty ?? 0}
                      onChange={(e) =>
                        updateArmorCheckPenalty(parseInt(e.target.value) || 0)
                      }
                      className="h-7 t-caption hide-number-spinner"
                    />
                  )}
                </div>
              </div>

              <Separator />

              {/* Saving Throws */}
              {SAVE_KEYS.map((sk) => {
                const bonusKey = sk as "fortitude" | "reflex" | "will";
                // Модификатор и владение считаются по правилам и потому не
                // редактируются: их задают характеристика, класс и уровень.
                // Руками остаются предметный и временный бонусы — их взять
                // неоткуда, кроме как со слов игрока.
                const parts = saveBreakdown(character, bonusKey, bonuses);
                const { ability, item, temp } = parts;
                const base = parts.proficiency;
                const runeBonus = parts.rune;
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
                            label: `Владение (${rankLabel(classProfs[sk])})`,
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
                        ]}
                        total={String(totalWithBonuses)}
                      >
                        <span className="t-body font-bold tabular-nums">
                          {totalWithBonuses}
                        </span>
                      </ValueTooltip>
                      {runeBonus > 0 && (
                        <span className="t-caption text-primary font-medium">
                          +{runeBonus}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      <div className="flex items-center gap-0.5 t-caption text-muted-foreground">
                        База
                        <span className="tabular-nums text-foreground">
                          {base >= 0 ? "+" : ""}
                          {base}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 t-caption text-muted-foreground">
                        Способн
                        <span className="tabular-nums text-foreground">
                          {ability >= 0 ? "+" : ""}
                          {ability}
                        </span>
                      </div>
                      {[
                        { key: `${sk}Item`, label: "Предм", val: item },
                        { key: `${sk}Temp`, label: "Врем", val: temp },
                      ].map((f) => (
                        <div key={f.key} className="flex items-center gap-0.5">
                          <span className="t-caption text-muted-foreground">
                            {f.label}
                          </span>
                          <Input
                            type="number"
                            value={f.val}
                            className="h-5 w-9 t-caption text-center p-0 hide-number-spinner"
                            onChange={(e) =>
                              updateNumeric(
                                f.key as keyof Pf2eCharacter,
                                parseInt(e.target.value) || 0,
                              )
                            }
                          />
                        </div>
                      ))}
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
                <div className="grid grid-cols-3 gap-1">
                  <div>
                    <label className="t-caption text-muted-foreground">
                      Макс
                    </label>
                    <ValueTooltip {...getHpBreakdown(character)}>
                      <Input
                        type="number"
                        min={0}
                        value={character.hpMax}
                        onChange={(e) =>
                          updateNumeric(
                            "hpMax",
                            Math.max(0, parseInt(e.target.value) || 0),
                          )
                        }
                        className="h-7 t-caption text-center hide-number-spinner"
                      />
                    </ValueTooltip>
                  </div>
                  <div>
                    <label className="t-caption text-muted-foreground">
                      Текущие
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={character.hpCurrent}
                      onChange={(e) =>
                        updateHpCurrent(
                          Math.max(0, parseInt(e.target.value) || 0),
                        )
                      }
                      className="h-7 t-caption text-center hide-number-spinner"
                    />
                  </div>
                  <div>
                    <label className="t-caption text-muted-foreground">
                      Временные
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={character.hpTemp}
                      onChange={(e) =>
                        updateNumeric(
                          "hpTemp",
                          Math.max(0, parseInt(e.target.value) || 0),
                        )
                      }
                      className="h-7 t-caption text-center hide-number-spinner"
                    />
                  </div>
                </div>
              </div>

              {/* Ночной отдых — по правилам, а не руками */}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full"
                aria-label="Ночной отдых"
                onClick={nightRest}
              >
                <Moon className="mr-1.5 h-4 w-4" />
                Ночной отдых
              </Button>

              {/* Лечение ранений: то, чем партия лечится между боями. Сложности
                  предлагаются по рангу Медицины — выше своего ранга не взять,
                  ниже можно всегда. */}
              {treatOptions.length > 0 ? (
                <div className="rounded border bg-card/50 p-1.5">
                  <div className="mb-1 flex items-center gap-1.5">
                    <HeartPulse className="h-4 w-4 text-primary" />
                    <span className="t-caption font-medium">
                      Лечение ранений
                    </span>
                    <span className="ml-auto t-caption text-muted-foreground">
                      Медицина {medicineMod >= 0 ? "+" : ""}
                      {medicineMod}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {treatOptions.map((option) => (
                      <button
                        key={option.dc}
                        type="button"
                        data-active={treatDc === option.dc}
                        aria-pressed={treatDc === option.dc}
                        aria-label={`Сложность лечения: ${option.label}`}
                        onClick={() => setTreatDc(option.dc)}
                        className="tap-mini rounded-full border border-border-strong px-2 t-caption font-medium transition-colors data-[active=true]:border-accent data-[active=true]:bg-accent data-[active=true]:text-accent-foreground"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  <label className="mt-1.5 flex items-center gap-1.5 t-caption text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={treatHour}
                      aria-label="Лечить целый час"
                      onChange={(e) => setTreatHour(e.target.checked)}
                    />
                    Лечить час — вылеченное удваивается
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-1.5 w-full"
                    aria-label="Лечение ранений"
                    onClick={treatWounds}
                  >
                    Лечить (10 минут)
                  </Button>
                  {!canTreatAgain(character.treatWoundsAt) ? (
                    <p className="mt-1 t-caption text-muted-foreground">
                      Невосприимчив ещё {minutesUntilTreat(character.treatWoundsAt)}{" "}
                      мин
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="t-caption text-muted-foreground">
                  Лечение ранений требует обучения Медицине.
                </p>
              )}

              {/* Dying/Wounded */}
              <div className="grid grid-cols-2 gap-1">
                <div className="rounded border p-1.5 bg-card/50">
                  <label className="t-caption font-medium text-muted-foreground">
                    Умирание
                  </label>
                  <Input
                    type="number"
                    min={0}
                    // Предел зависит от черты «Живучий»: с ней он пять, а не
                    // четыре, и жёсткая четвёрка обрезала законное значение.
                    max={dyingThreshold(character.feats, 0)}
                    value={character.dying}
                    onChange={(e) =>
                      updateNumeric(
                        "dying",
                        Math.max(
                          0,
                          Math.min(
                            dyingThreshold(character.feats, 0),
                            parseInt(e.target.value) || 0,
                          ),
                        ),
                      )
                    }
                    className="h-7 t-caption text-center hide-number-spinner"
                  />
                </div>
                <div className="rounded border p-1.5 bg-card/50">
                  <label className="t-caption font-medium text-muted-foreground">
                    Ранен
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={4}
                    value={character.wounded}
                    onChange={(e) =>
                      updateNumeric(
                        "wounded",
                        Math.max(0, Math.min(4, parseInt(e.target.value) || 0)),
                      )
                    }
                    className="h-7 t-caption text-center hide-number-spinner"
                  />
                </div>
              </div>

              {/* Resistances / Immunities / Conditions */}
              <div className="space-y-1">
                <div>
                  <label className="t-caption font-medium text-muted-foreground">
                    Сопротивления
                  </label>
                  <Input
                    value={character.resistances}
                    onChange={(e) => updateField("resistances", e.target.value)}
                    className="h-7 t-caption"
                  />
                </div>
                <div>
                  <label className="t-caption font-medium text-muted-foreground">
                    Иммунитеты
                  </label>
                  <Input
                    value={character.immunities}
                    onChange={(e) => updateField("immunities", e.target.value)}
                    className="h-7 t-caption"
                  />
                </div>
                <div>
                  <label className="t-caption font-medium text-muted-foreground">
                    Состояния
                  </label>
                  <Input
                    value={character.conditions}
                    onChange={(e) => updateField("conditions", e.target.value)}
                    className="h-7 t-caption"
                  />
                </div>
              </div>

              <Separator />

              {/* Perception */}
              <div className="rounded border p-2 bg-card/50">
                <div className="flex items-center gap-2 mb-1">
                  <ValueTooltip {...getPerceptionBreakdown(character)}>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-accent bg-accent/10 text-base font-bold text-accent">
                      {perceptionTotal(character)}
                    </div>
                  </ValueTooltip>
                  <div>
                    <span className="t-caption font-semibold text-foreground">
                      Внимание
                    </span>
                  </div>
                </div>
                <div>
                  <label className="t-caption font-medium text-muted-foreground">
                    Чувства
                  </label>
                  <Input
                    value={character.senses}
                    onChange={(e) => updateField("senses", e.target.value)}
                    className="h-7 t-caption"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
          {/* Speed + Initiative */}
          <Card className="py-0 ring-1 ring-border">
            <CardContent className="py-0.5 px-2">
              <div className="flex items-center gap-1">
                <Footprints className="h-4 w-4 text-chart-3" />
                <div className="flex items-center gap-1">
                  <span className="t-caption font-semibold text-foreground">
                    Скорость
                  </span>
                  <Input
                    type="number"
                    min={0}
                    value={character.speed}
                    onChange={(e) =>
                      updateNumeric(
                        "speed",
                        Math.max(0, parseInt(e.target.value) || 0),
                      )
                    }
                    className="h-7 w-16 t-body text-center hide-number-spinner"
                  />
                  <span className="t-caption text-muted-foreground">фт</span>
                  {/* В поле лежит базовая скорость: народ плюс черты. Броню
                      снимают и надевают, поэтому её штраф не вписывается в
                      поле, а показывается рядом. */}
                  {armorSpeedPenalty(
                    character.armorType ?? "",
                    character.strength,
                  ) > 0 && (
                    <span
                      className="t-caption text-muted-foreground"
                      title={`Штраф от брони «${character.armorType}» при Силе ${character.strength}`}
                    >
                      → {effectiveSpeed(character)} фт в броне
                    </span>
                  )}
                </div>
                <Separator orientation="vertical" className="h-3" />
                <div className="flex items-center gap-1">
                  <Zap className="h-4 w-4 text-accent" />
                  <span className="t-caption font-semibold text-foreground">
                    Инициатива
                  </span>
                  {/* Инициатива — это бросок Внимания, а не отдельное поле:
                      вписанное руками число расходилось с Вниманием при любом
                      повышении уровня. */}
                  <span className="t-body font-semibold text-foreground">
                    {initiativeTotal(character)}
                  </span>
                </div>
                <Separator orientation="vertical" className="h-3" />
                <div className="flex items-center gap-1.5 flex-1">
                  <span className="t-caption font-medium text-muted-foreground">
                    Типы передвижения
                  </span>
                  <Input
                    value={character.speedTypes}
                    onChange={(e) => updateField("speedTypes", e.target.value)}
                    className="h-7 t-caption flex-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Melee Attacks */}
          <Card className="ring-1 ring-border">
            <CardContent className="p-3">
              <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Swords className="h-3.5 w-3.5 text-destructive" />
                Атаки ближнего боя
              </h3>
              <div className="space-y-1">
                <div className="grid grid-cols-4 gap-1 t-caption text-muted-foreground font-medium px-1">
                  <span>Оружие</span>
                  <span className="text-center">Бонус</span>
                  <span className="text-center">Урон</span>
                  <span className="text-center">Особенности</span>
                </div>
                {character.meleeAttacks.map((atk, i) => (
                  <div key={i} className="grid grid-cols-4 gap-1">
                    <Input
                      value={atk.name}
                      onChange={(e) =>
                        updateAttack("meleeAttacks", i, "name", e.target.value)
                      }
                      className="h-7 t-caption"
                    />
                    <div className="relative">
                      <Input
                        type="number"
                        value={atk.bonus}
                        onChange={(e) =>
                          updateAttack(
                            "meleeAttacks",
                            i,
                            "bonus",
                            parseInt(e.target.value) || 0,
                          )
                        }
                        className="h-7 t-caption text-center hide-number-spinner"
                      />
                      {bonuses.meleeAttack > 0 && (
                        <span className="absolute -top-1.5 -right-1 t-caption text-primary font-medium">
                          +{bonuses.meleeAttack}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        value={atk.damage}
                        onChange={(e) =>
                          updateAttack(
                            "meleeAttacks",
                            i,
                            "damage",
                            e.target.value,
                          )
                        }
                        className="h-7 t-caption text-center"
                      />
                      {bonuses.meleeDamage > 0 && (
                        <span className="absolute -top-1.5 -right-1 t-caption text-primary font-medium">
                          +{bonuses.meleeDamage}
                        </span>
                      )}
                    </div>
                    <Input
                      value={atk.traits}
                      onChange={(e) =>
                        updateAttack(
                          "meleeAttacks",
                          i,
                          "traits",
                          e.target.value,
                        )
                      }
                      className="h-7 t-caption text-center"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Ranged Attacks */}
          <Card className="ring-1 ring-border">
            <CardContent className="p-3">
              <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Crosshair className="h-3.5 w-3.5 text-accent" />
                Атаки дальнего боя
              </h3>
              <div className="space-y-1">
                <div className="grid grid-cols-4 gap-1 t-caption text-muted-foreground font-medium px-1">
                  <span>Оружие</span>
                  <span className="text-center">Бонус</span>
                  <span className="text-center">Урон</span>
                  <span className="text-center">Особенности</span>
                </div>
                {character.rangedAttacks.map((atk, i) => (
                  <div key={i} className="grid grid-cols-4 gap-1">
                    <Input
                      value={atk.name}
                      onChange={(e) =>
                        updateAttack("rangedAttacks", i, "name", e.target.value)
                      }
                      className="h-7 t-caption"
                    />
                    <div className="relative">
                      <Input
                        type="number"
                        value={atk.bonus}
                        onChange={(e) =>
                          updateAttack(
                            "rangedAttacks",
                            i,
                            "bonus",
                            parseInt(e.target.value) || 0,
                          )
                        }
                        className="h-7 t-caption text-center hide-number-spinner"
                      />
                      {bonuses.rangedAttack > 0 && (
                        <span className="absolute -top-1.5 -right-1 t-caption text-primary font-medium">
                          +{bonuses.rangedAttack}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        value={atk.damage}
                        onChange={(e) =>
                          updateAttack(
                            "rangedAttacks",
                            i,
                            "damage",
                            e.target.value,
                          )
                        }
                        className="h-7 t-caption text-center"
                      />
                      {bonuses.rangedDamage > 0 && (
                        <span className="absolute -top-1.5 -right-1 t-caption text-primary font-medium">
                          +{bonuses.rangedDamage}
                        </span>
                      )}
                    </div>
                    <Input
                      value={atk.traits}
                      onChange={(e) =>
                        updateAttack(
                          "rangedAttacks",
                          i,
                          "traits",
                          e.target.value,
                        )
                      }
                      className="h-7 t-caption text-center"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Weapon Proficiency */}
          <Card className="ring-1 ring-border">
            <CardContent className="p-3">
              <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Sword className="h-3.5 w-3.5 text-accent" />
                Владение оружием
              </h3>
              <div className="space-y-1">
                {weaponProfs.map((wp, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      value={wp.name}
                      onChange={(e) =>
                        updateWeaponProficiency(i, "name", e.target.value)
                      }
                      className="h-7 flex-1 t-caption"
                    />
                    <ProficiencyCells level={wp.proficiencyLevel} />
                    <select
                      value={wp.proficiencyLevel}
                      onChange={(e) =>
                        updateWeaponProficiency(
                          i,
                          "proficiencyLevel",
                          e.target.value,
                        )
                      }
                      className="h-7 w-24 t-caption rounded border border-input bg-background px-1 text-center"
                    >
                      {PROFICIENCY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Armor Proficiency */}
          <Card className="ring-1 ring-border">
            <CardContent className="p-3">
              <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-accent" />
                Владение бронёй
              </h3>
              <div className="space-y-1">
                {armorProfs.map((ap, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      value={ap.name}
                      onChange={(e) =>
                        updateArmorProficiency(i, "name", e.target.value)
                      }
                      className="h-7 flex-1 t-caption"
                    />
                    <ProficiencyCells level={ap.proficiencyLevel} />
                    <select
                      value={ap.proficiencyLevel}
                      onChange={(e) =>
                        updateArmorProficiency(
                          i,
                          "proficiencyLevel",
                          e.target.value,
                        )
                      }
                      className="h-7 w-24 t-caption rounded border border-input bg-background px-1 text-center"
                    >
                      {PROFICIENCY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Skills + Languages */}
        <div className="space-y-3">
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
                  const skillFeatBonus =
                    derivePlayerFeatEffects(character.feats).skillBonuses[
                      skill.name
                    ] ?? 0;
                  const total = computeSkillTotal(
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
                    <div key={i} className="grid grid-cols-3 gap-1">
                      <Input
                        value={skill.name}
                        onChange={(e) => updateSkill(i, "name", e.target.value)}
                        className="h-7 t-caption"
                      />
                      <ValueTooltip
                        formula="модификатор + владение + предмет + временный − штраф брони"
                        lines={[
                          {
                            label: "Модификатор",
                            value: signed(skill.ability),
                          },
                          {
                            label: `Владение (${PROFICIENCY_OPTIONS.find((o) => o.value === skill.proficiencyLevel)?.label ?? skill.proficiencyLevel})`,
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
                          ...(armorPenalty > 0
                            ? [
                                {
                                  label: "Штраф брони",
                                  value: `−${armorPenalty}`,
                                },
                              ]
                            : []),
                        ]}
                        total={signed(total)}
                      >
                        <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-primary bg-primary/10 text-lg font-bold text-primary">
                          {signed(total)}
                        </div>
                      </ValueTooltip>
                      <select
                        value={skill.proficiencyLevel}
                        onChange={(e) =>
                          updateSkill(i, "proficiencyLevel", e.target.value)
                        }
                        className="h-7 t-caption rounded border border-input bg-background px-1 text-center"
                      >
                        {PROFICIENCY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Languages */}
          <Card className="ring-1 ring-border">
            <CardContent className="p-3">
              <h3 className="t-caption font-bold text-foreground uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Languages className="h-3.5 w-3.5 text-chart-3" />
                Языки
              </h3>
              <Input
                value={character.languages}
                onChange={(e) => updateField("languages", e.target.value)}
                className="h-7 t-caption"
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Питомец и фамильяр */}
      <Card className="ring-1 ring-border">
        <CardContent className="p-3 space-y-3">
          <h3 className="t-caption font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
            <PawPrint className="h-3.5 w-3.5 text-chart-3" />
            Питомец и фамильяр
          </h3>
          {!companionStats && !familiarStats && (
            <div className="t-caption text-muted-foreground">
              Выбранный при повышении уровня спутник или фамильяр ещё не
              появился здесь.
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {companionStats && (
              <Card className="ring-1 ring-border">
                <CardContent className="p-3">
                  <div className="flex items-center gap-1.5 mb-2">
                    <PawPrint className="h-3.5 w-3.5 text-accent" />
                    <span className="t-caption font-bold text-primary uppercase tracking-wider">
                      Спутник
                    </span>
                  </div>
                  {/* Лицо спутника: по умолчанию подбирается по виду. */}
                  <div className="mb-2">
                    <PetPortraitPicker
                      pet={{ portrait: companionStats.portrait, type: character.companion }}
                      name={companionStats.name}
                      onChange={(portrait) =>
                        updateCompanionStats("companionStats", "portrait", portrait)
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div>
                      <label className="t-caption font-medium text-muted-foreground uppercase">
                        Имя
                      </label>
                      <Input
                        value={companionStats.name}
                        onChange={(e) =>
                          updateCompanionStats(
                            "companionStats",
                            "name",
                            e.target.value,
                          )
                        }
                        className="h-7 t-caption"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="t-caption font-medium text-muted-foreground uppercase">
                          HP
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={companionStats.hp}
                          onChange={(e) =>
                            updateCompanionStats(
                              "companionStats",
                              "hp",
                              Math.max(0, parseInt(e.target.value) || 0),
                            )
                          }
                          className="h-7 w-full t-caption"
                        />
                      </div>
                      <div>
                        <label className="t-caption font-medium text-muted-foreground uppercase">
                          КД
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={companionStats.ac}
                          onChange={(e) =>
                            updateCompanionStats(
                              "companionStats",
                              "ac",
                              Math.max(0, parseInt(e.target.value) || 0),
                            )
                          }
                          className="h-7 w-full t-caption"
                        />
                      </div>
                      <div>
                        <label className="t-caption font-medium text-muted-foreground uppercase">
                          Скорость
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={companionStats.speed}
                          onChange={(e) =>
                            updateCompanionStats(
                              "companionStats",
                              "speed",
                              Math.max(0, parseInt(e.target.value) || 0),
                            )
                          }
                          className="h-7 w-full t-caption"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="t-caption font-medium text-muted-foreground uppercase">
                        Атака
                      </label>
                      <Input
                        value={companionStats.attack}
                        onChange={(e) =>
                          updateCompanionStats(
                            "companionStats",
                            "attack",
                            e.target.value,
                          )
                        }
                        className="h-7 t-caption"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            {familiarStats && (
              <Card className="ring-1 ring-border">
                <CardContent className="p-3">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Sparkles className="h-3.5 w-3.5 text-chart-3" />
                    <span className="t-caption font-bold text-primary uppercase tracking-wider">
                      Фамильяр
                    </span>
                  </div>
                  <div className="mb-2">
                    <PetPortraitPicker
                      pet={{ portrait: familiarStats.portrait, type: character.familiar }}
                      name={familiarStats.name}
                      onChange={(portrait) =>
                        updateCompanionStats("familiarStats", "portrait", portrait)
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div>
                      <label className="t-caption font-medium text-muted-foreground uppercase">
                        Имя
                      </label>
                      <Input
                        value={familiarStats.name}
                        onChange={(e) =>
                          updateCompanionStats(
                            "familiarStats",
                            "name",
                            e.target.value,
                          )
                        }
                        className="h-7 t-caption"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="t-caption font-medium text-muted-foreground uppercase">
                          HP
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={familiarStats.hp}
                          onChange={(e) =>
                            updateCompanionStats(
                              "familiarStats",
                              "hp",
                              Math.max(0, parseInt(e.target.value) || 0),
                            )
                          }
                          className="h-7 w-full t-caption"
                        />
                      </div>
                      <div>
                        <label className="t-caption font-medium text-muted-foreground uppercase">
                          КД
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={familiarStats.ac}
                          onChange={(e) =>
                            updateCompanionStats(
                              "familiarStats",
                              "ac",
                              Math.max(0, parseInt(e.target.value) || 0),
                            )
                          }
                          className="h-7 w-full t-caption"
                        />
                      </div>
                      <div>
                        <label className="t-caption font-medium text-muted-foreground uppercase">
                          Скорость
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={familiarStats.speed}
                          onChange={(e) =>
                            updateCompanionStats(
                              "familiarStats",
                              "speed",
                              Math.max(0, parseInt(e.target.value) || 0),
                            )
                          }
                          className="h-7 w-full t-caption"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="t-caption font-medium text-muted-foreground uppercase">
                        Атака
                      </label>
                      <Input
                        value={familiarStats.attack}
                        onChange={(e) =>
                          updateCompanionStats(
                            "familiarStats",
                            "attack",
                            e.target.value,
                          )
                        }
                        className="h-7 t-caption"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Черты: правка списка */}
      <Card className="ring-1 ring-border">
        <CardContent className="p-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="t-caption font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Черты
            </h3>
            <span className="t-caption text-muted-foreground">
              {(character.feats ?? []).length} шт.
            </span>
          </div>

          <FeatEditor
            character={character}
            onAdd={addFeat}
            onRemove={removeFeat}
          />
        </CardContent>
      </Card>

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
              <Input
                type="number"
                value={character.spellDc}
                onChange={(e) =>
                  updateNumeric("spellDc", Number(e.target.value))
                }
                className="h-7 w-16 t-caption"
              />
            </div>
          </div>

          {/* Slots */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 t-caption">
            <span className="t-caption uppercase text-muted-foreground">
              Слоты:
            </span>
            {spellLevels.length === 0 && (
              <span className="text-muted-foreground">—</span>
            )}
            {spellLevels.map((lvl) => (
              <label key={lvl} className="flex items-center gap-1">
                <span className="text-muted-foreground">{lvl} ур.:</span>
                <Input
                  type="number"
                  min={0}
                  value={character.spellSlots?.[String(lvl)] ?? 0}
                  onChange={(e) => updateSpellSlot(lvl, Number(e.target.value))}
                  className="h-7 w-14 t-caption"
                />
              </label>
            ))}
          </div>

          {/* Spells */}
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
              {(character.spells ?? []).map((id) => {
                const spell = getSpellById(id);
                return (
                  <div
                    key={id}
                    className="flex items-center gap-2 t-caption rounded border p-1.5 bg-card/50"
                  >
                    <span className="flex-1 min-w-0">
                      {spell ? spell.name : id}
                      {spell && (
                        <span className="text-muted-foreground ml-1.5">
                          (уровень {spell.level})
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      aria-label="Удалить заклинание"
                      onClick={() => removeSpell(id)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      X
                    </button>
                  </div>
                );
              })}
            </div>
            <select
              className="mt-1.5 h-7 w-full t-caption rounded border bg-card"
              value={newSpell}
              onChange={(e) => {
                const id = e.target.value;
                setNewSpell("");
                if (id) addSpell(id);
              }}
            >
              <option value="">+ Добавить заклинание…</option>
              {availableSpells.map((s) => (
                <option key={s.id} value={s.id}>
                  Ур.{s.level} — {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Focuses */}
          <div>
            <div className="t-caption uppercase text-muted-foreground mb-1">
              Фокусы
            </div>
            <div className="space-y-1">
              {(character.focuses ?? []).length === 0 && (
                <div className="t-caption text-muted-foreground">Нет фокусов</div>
              )}
              {(character.focuses ?? []).map((id) => {
                const focus = getFocusSpellById(id);
                return (
                  <div
                    key={id}
                    className="flex items-center gap-2 t-caption rounded border p-1.5 bg-card/50"
                  >
                    <span className="flex-1 min-w-0">
                      {focus ? focus.name : id}
                    </span>
                    <button
                      type="button"
                      aria-label="Удалить фокус"
                      onClick={() => removeFocus(id)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      X
                    </button>
                  </div>
                );
              })}
            </div>
            <select
              className="mt-1.5 h-7 w-full t-caption rounded border bg-card"
              value={newFocus}
              onChange={(e) => {
                const id = e.target.value;
                setNewFocus("");
                if (id) addFocus(id);
              }}
            >
              <option value="">+ Добавить фокус…</option>
              {availableFocusSpells.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Level Up Wizard */}
      <LevelUpWizard
        character={character}
        open={levelUpOpen}
        onOpenChange={setLevelUpOpen}
        onLevelUpComplete={() => {
          setRefreshCounter((c) => c + 1);
          router.push("/character");
        }}
      />

      {/* Confirm Reset Dialog */}
      <Dialog open={confirmReset} onOpenChange={setConfirmReset}>
        <DialogContent className="max-w-sm max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Новый персонаж
            </DialogTitle>
            <DialogDescription>
              Текущий персонаж будет заменён пустым листом. Убедитесь, что вы
              сохранили все важные данные. Это действие нельзя отменить.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirmReset(false)}
              disabled={confirmActionLoading}
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              onClick={handleReset}
              disabled={confirmActionLoading}
            >
              {confirmActionLoading ? (
                <>Создаём...</>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-1.5" />
                  Создать нового
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Reset Levels Dialog */}
      <Dialog open={confirmResetLevels} onOpenChange={setConfirmResetLevels}>
        <DialogContent className="max-w-sm max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Сбросить уровни
            </DialogTitle>
            <DialogDescription>
              Уровень персонажа будет опущен до 0, а повышения характеристик —
              сброшены, чтобы можно было заново пройти мастер повышения уровня.
              Это действие нельзя отменить.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirmResetLevels(false)}
              disabled={confirmActionLoading}
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              onClick={handleResetLevels}
              disabled={confirmActionLoading}
            >
              {confirmActionLoading ? (
                <>Сбрасываем...</>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4 mr-1.5" />
                  Сбросить уровни
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
