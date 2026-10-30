"use client";

import { Check, Minus, Sparkles, Mars, Venus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  RACES_DATA,
  CLASSES_DATA,
  getCombinationComment,
} from "@/lib/character-data";
import { heritagesFor } from "@/lib/ancestries";

interface RaceClassPickerProps {
  stage?: "all" | "ancestry" | "details";
  selectedRace: string;
  selectedClass: string;
  selectedHeritage?: string;
  selectedGender?: string;
  onRaceChange: (race: string) => void;
  onClassChange: (className: string) => void;
  onHeritageChange?: (heritage: string) => void;
  onGenderChange?: (gender: string) => void;
}

export function RaceClassPicker({
  stage = "all",
  selectedRace,
  selectedClass,
  selectedHeritage,
  selectedGender,
  onRaceChange,
  onClassChange,
  onHeritageChange,
  onGenderChange,
}: RaceClassPickerProps) {
  // Наследие — отдельный выбор поверх народа: полуэльф и полуорк доступны
  // только человеку, аасимар и тифлинг — любому народу. Раньше все четверо
  // стояли в ряду народов, будто это отдельные расы.
  const heritages = selectedRace ? heritagesFor(selectedRace) : [];
  const comment =
    selectedRace && selectedClass
      ? getCombinationComment(selectedRace, selectedClass)
      : null;

  return (
    <TooltipProvider delay={300}>
      <div className="grid gap-6 py-2">
        {stage !== "details" && (
          <div className="grid gap-3">
            <p className="t-body font-medium text-muted-foreground">
              1. Выберите народ
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {RACES_DATA.map((race) => (
                <Tile
                  key={race.name}
                  label={race.name}
                  description={race.description}
                  icon={race.icon}
                  selected={selectedRace === race.name}
                  onClick={() => onRaceChange(race.name)}
                />
              ))}
            </div>
          </div>
        )}

        {stage !== "details" && heritages.length > 0 && onHeritageChange && (
          <div className="grid gap-3">
            <p className="t-body font-medium text-muted-foreground">
              2. Наследие{" "}
              <span className="font-normal t-caption">
                — необязательно, уточнение внутри народа
              </span>
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <Tile
                label="Без наследия"
                description="Обычный представитель своего народа. Наследие можно не брать."
                icon={Minus}
                selected={!selectedHeritage}
                onClick={() => onHeritageChange("")}
              />
              {heritages.map((h) => (
                <Tile
                  key={h.name}
                  label={h.name}
                  description={h.description}
                  icon={Sparkles}
                  selected={selectedHeritage === h.name}
                  onClick={() => onHeritageChange(h.name)}
                />
              ))}
            </div>
          </div>
        )}

        {stage !== "ancestry" && (
          <div className="grid gap-3">
            <p className="t-body font-medium text-muted-foreground">
              {heritages.length > 0 && onHeritageChange ? "3" : "2"}. Выберите
              класс
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {CLASSES_DATA.map((cls) => (
                <Tile
                  key={cls.name}
                  label={cls.name}
                  description={cls.description}
                  icon={cls.icon}
                  selected={selectedClass === cls.name}
                  onClick={() => onClassChange(cls.name)}
                />
              ))}
            </div>
          </div>
        )}

        {stage !== "ancestry" && onGenderChange && (
          <div className="grid gap-3">
            <p className="t-body font-medium text-muted-foreground">
              Пол{" "}
              <span className="font-normal t-caption">
                — на правила не влияет, задаёт лицо по умолчанию
              </span>
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              <Tile
                label="Не указан"
                description="Лицо подберётся из общего набора, как и раньше."
                icon={Minus}
                selected={!selectedGender}
                onClick={() => onGenderChange("")}
              />
              <Tile
                label="Мужской"
                description="Лицо по умолчанию будет мужским."
                icon={Mars}
                selected={selectedGender === "male"}
                onClick={() => onGenderChange("male")}
              />
              <Tile
                label="Женский"
                description="Лицо по умолчанию будет женским."
                icon={Venus}
                selected={selectedGender === "female"}
                onClick={() => onGenderChange("female")}
              />
            </div>
          </div>
        )}

        {stage !== "ancestry" && comment && (
          <div className="mt-2 rounded-lg border bg-muted/30 px-4 py-3 t-body text-center animate-in fade-in slide-in-from-bottom-2 duration-300">
            <span className="text-muted-foreground">{comment}</span>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}

function Tile({
  label,
  description,
  icon: Icon,
  selected,
  onClick,
}: {
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            onClick={onClick}
            className={cn(
              "relative flex flex-col items-center gap-1.5 rounded-lg border-2 px-3 py-3 text-center transition-all duration-150 cursor-pointer",
              "hover:border-primary hover:bg-accent",
              selected
                ? "border-primary bg-primary/10 ring-1 ring-primary"
                : "border-transparent bg-muted/40",
            )}
          />
        }
      >
        {selected && (
          <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-3" />
          </span>
        )}
        <Icon className="size-6 text-muted-foreground" />
        <span className="t-caption font-medium leading-tight">{label}</span>
      </TooltipTrigger>
      <TooltipContent
        side="top"
        align="center"
        className="max-w-56 text-center"
      >
        <p>{description}</p>
      </TooltipContent>
    </Tooltip>
  );
}
