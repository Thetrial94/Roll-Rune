"use client";

import { Moon, Monitor, Sun } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { useTheme } from "@/components/theme-provider";

const options = [
  { value: "light" as const, label: "Светлая", icon: Sun },
  { value: "dark" as const, label: "Тёмная", icon: Moon },
  { value: "system" as const, label: "Системная", icon: Monitor },
];

export function ThemeToggle() {
  const { mode, setMode } = useTheme();

  const current = options.find((o) => o.value === mode) ?? options[2];
  const Icon = current.icon;

  return (
    <Select
      value={mode}
      onValueChange={(v) => setMode(v as "light" | "dark" | "system")}
    >
      <SelectTrigger
        aria-label={current.label}
        className="h-8 w-min gap-1 border-0 bg-transparent px-2 hover:bg-accent focus:bg-accent [&_svg]:pointer-events-auto"
      >
        <Icon className="size-4 shrink-0" />
        <span className="hidden sm:inline t-caption">{current.label}</span>
      </SelectTrigger>
      <SelectContent align="end">
        {options.map(({ value, label, icon: Icon }) => (
          <SelectItem key={value} value={value}>
            <Icon className="size-4" />
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
