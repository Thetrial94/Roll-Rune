"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Swords, Play, Trash2, Users, Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGm } from "@/components/gm-provider";
import {
  campaignPartyMembers,
  deleteEncounter,
  getActiveCampaign,
  renameEncounter,
  type SavedEncounter,
} from "@/lib/gm-store";
import { adjustedLevel, type Difficulty } from "@/lib/encounter";
import { buildCombatants, createTracker } from "@/lib/tracker";
import { loadBattles, saveBattles, startBattle } from "@/lib/battles-store";

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  trivial: "тривиальная",
  low: "лёгкая",
  moderate: "средняя",
  severe: "трудная",
  extreme: "экстремальная",
};

/** Короткий состав боя одной строкой. */
function composition(encounter: SavedEncounter): string {
  return encounter.entries
    .map((e) => {
      if (e.kind === "hazard") {
        return `${e.hazard.name} (опасность)`;
      }
      const level = adjustedLevel(e.creature.level, e.adjustment);
      const mark =
        e.adjustment === "ELITE" ? " ⬆" : e.adjustment === "WEAK" ? " ⬇" : "";
      return `${e.count > 1 ? `${e.count}× ` : ""}${e.creature.name}${mark} (ур. ${level})`;
    })
    .join(", ");
}

export function GmEncounters() {
  const { state, update, ready } = useGm();
  const router = useRouter();
  const campaign = getActiveCampaign(state);

  if (!ready) {
    return (
      <div className="container mx-auto px-4 py-8 text-sm text-muted-foreground">
        Загружаю заготовки…
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-2xl rounded-xl border border-dashed p-8 text-center">
          <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
          <h1 className="text-lg font-semibold">Нет активной кампании</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Заготовленные бои хранятся внутри кампании. Создайте кампанию или
            выберите активную, и заготовки появятся здесь.
          </p>
          <Button
            className="mt-4"
            onClick={() => router.push("/gm/campaigns")}
          >
            К кампаниям
          </Button>
        </div>
      </div>
    );
  }

  const run = (encounter: SavedEncounter) => {
    const party = campaignPartyMembers(campaign);
    const combatants = buildCombatants(encounter.entries, party);
    const tracker = createTracker(
      encounter.name,
      combatants,
      new Date().toISOString()
    );
    saveBattles(
      startBattle(loadBattles(), {
        tracker,
        campaignId: campaign.id,
        xpAward: encounter.totalXp,
      })
    );
    router.push("/encounter/run");
  };

  const remove = (encounter: SavedEncounter) => {
    toast(`Удалить «${encounter.name}»?`, {
      action: {
        label: "Удалить",
        onClick: () => {
          update((prev) => deleteEncounter(prev, campaign.id, encounter.id));
          toast.success("Заготовка удалена");
        },
      },
      cancel: { label: "Отмена", onClick: () => {} },
    });
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Заготовленные бои
          </h1>
          <p className="text-sm text-muted-foreground">
            Кампания «{campaign.name}» · {campaign.members.length} игрок(ов) ·
            уровень партии {campaign.partyLevel}. Запуск отправляет состав в
            трекер вместе с игроками.
          </p>
        </header>

        {campaign.encounters.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <Swords className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Пока пусто. Соберите бой в генераторе и нажмите там
              «Сохранить» — он попадёт сюда.
            </p>
            <Button
              className="mt-4"
              onClick={() => router.push("/encounter")}
            >
              <Dices className="mr-1.5 h-4 w-4" />
              В генератор
            </Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {campaign.encounters.map((encounter) => (
              <li
                key={encounter.id}
                className="rounded-xl border bg-card p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    className="h-9 max-w-sm flex-1 font-medium"
                    value={encounter.name}
                    aria-label="Название боя"
                    onChange={(e) =>
                      update((prev) =>
                        renameEncounter(
                          prev,
                          campaign.id,
                          encounter.id,
                          e.target.value
                        )
                      )
                    }
                  />
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                    {encounter.totalXp} XP ·{" "}
                    {DIFFICULTY_LABEL[encounter.difficulty] ??
                      encounter.difficulty}
                  </span>
                  <div className="ml-auto flex items-center gap-2">
                    <Button size="sm" onClick={() => run(encounter)}>
                      <Play className="mr-1.5 h-3.5 w-3.5" />
                      Запустить
                    </Button>
                    <button
                      type="button"
                      onClick={() => remove(encounter)}
                      aria-label="Удалить заготовку"
                      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground">
                  {composition(encounter)}
                </p>

                <p className="text-xs text-muted-foreground">
                  Собран под {encounter.partySize} игрок(ов) уровня{" "}
                  {encounter.partyLevel}
                  {encounter.partyLevel !== campaign.partyLevel
                    ? ` · сейчас у партии уровень ${campaign.partyLevel}`
                    : ""}
                </p>
              </li>
            ))}
          </ul>
        )}

        {campaign.encounters.length > 0 && (
          <Link
            href="/encounter"
            className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            <Dices className="h-4 w-4" />
            Собрать ещё один бой
          </Link>
        )}
      </div>
    </div>
  );
}
