"use client";

import Link from "next/link";
import { Users, Star, ArrowRight } from "lucide-react";
import { useGm } from "@/components/gm-provider";
import { XP_PER_LEVEL, getActiveCampaign, partySize } from "@/lib/gm-store";

/** Карточка активной кампании на обзоре мастера. */
export function GmActiveCampaignCard() {
  const { state, ready } = useGm();
  if (!ready) return null;

  const active = getActiveCampaign(state);
  const total = state.campaigns.filter((c) => !c.archived).length;

  if (!active) {
    return (
      <Link
        href="/gm/campaigns"
        className="group flex items-start gap-4 rounded-xl border border-dashed bg-card/50 p-5 transition-colors hover:border-primary hover:bg-accent/20"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-1.5 font-semibold">
            Создайте первую кампанию
            <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-70" />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Состав игроков и уровень партии нужны, чтобы генератор столкновений
            считал бюджет опыта под ваш стол.
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href="/gm/campaigns"
      className="group flex items-start gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary hover:bg-accent/20"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
        <Star className="h-5 w-5 fill-current" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 font-semibold">
          <span className="truncate">{active.name}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
        </div>
        <div className="mt-1 text-sm text-muted-foreground">
          {partySize(active)} игрок(ов) · уровень партии {active.partyLevel}
          {active.progression === "xp"
            ? ` · опыт ${active.xp}/${XP_PER_LEVEL}`
            : " · рост по вехам"}
          {total > 1 ? ` · всего кампаний: ${total}` : ""}
        </div>
        {active.summary && (
          <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
            {active.summary}
          </p>
        )}
      </div>
    </Link>
  );
}
