"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

import { getFeatsByIds } from "@/lib/feats-data";

/**
 * Черты персонажа на боевом экране.
 *
 * У игрока в бою были удары, щит, укрытие, заклинания и состояния — но не его
 * собственные черты. «Двойной выпад», «Уверенный удар», «Ответный удар» живут
 * в справочнике развития, то есть в другом разделе: применяют их в бою, а
 * читают — где угодно, только не там.
 *
 * Здесь список свёрнут: он длинный, а нужна из него обычно одна черта. Текст
 * разворачивается по нажатию — тем же движением, каким игрок ищет её в
 * справочнике, только не уходя с боя.
 */
export function CombatFeats({ feats }: { feats: string[] | undefined }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const list = getFeatsByIds(feats ?? []).sort((a, b) =>
    a.name.localeCompare(b.name, "ru")
  );
  if (list.length === 0) return null;

  return (
    <details className="rounded-[20px] px-[17px] py-2" style={{ background: "rgba(0,0,0,.18)" }}>
      <summary
        className="press tap-mini flex cursor-pointer list-none items-center gap-2 t-caption font-semibold"
        style={{ color: "var(--text-secondary)" }}
      >
        <Sparkles className="h-[15px] w-[15px]" />
        Черты
        <span className="font-normal" style={{ color: "var(--text-muted)" }}>
          {list.length}
        </span>
      </summary>
      <ul className="mt-2 space-y-1 pb-2">
        {list.map((feat) => (
          <li key={feat.id}>
            <button
              type="button"
              onClick={() => setOpenId((id) => (id === feat.id ? null : feat.id))}
              aria-expanded={openId === feat.id}
              className="press tap-mini w-full rounded-lg px-2 py-1 text-left t-caption font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              {feat.name}
              <span className="ml-1.5 font-normal" style={{ color: "var(--text-muted)" }}>
                ур. {feat.level}
              </span>
            </button>
            {openId === feat.id ? (
              <p className="px-2 pb-1.5 t-caption" style={{ color: "var(--text-muted)" }}>
                {feat.effect || feat.description}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </details>
  );
}
