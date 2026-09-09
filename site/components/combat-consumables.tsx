"use client";

import { useCallback, useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { toast } from "sonner";

import type { InventoryItem } from "@/lib/models";

/**
 * Зелья и эликсиры на боевом экране.
 *
 * Зелье лечения пьют посреди боя — это и есть его смысл, — а сумка была
 * отдельным разделом: чтобы отметить выпитое, игрок уходил с боевого экрана,
 * искал предмет в списке и правил количество руками. Здесь то же самое одним
 * нажатием, и выпитое сразу попадает в журнал боя.
 *
 * Показываются только зелья: их пьют в бою. Оружие, броня и прочая сумка
 * остаются в своём разделе — в бою их не перебирают.
 */
export function CombatConsumables({ onUse }: { onUse: (text: string) => void }) {
  const [items, setItems] = useState<InventoryItem[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/inventory")
      .then((r) => (r.ok ? r.json() : []))
      // Сумка недоступна — это не повод ронять боевой экран: он и без неё
      // делает всё остальное.
      .catch(() => [])
      .then((data: InventoryItem[]) => {
        if (alive) setItems(Array.isArray(data) ? data : []);
      });
    return () => {
      alive = false;
    };
  }, []);

  const use = useCallback(
    async (item: InventoryItem) => {
      if (item.quantity <= 0 || busy) return;
      setBusy(item.id);
      const next = { ...item, quantity: item.quantity - 1 };
      try {
        const res = await fetch("/api/inventory", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        if (res.ok) {
          setItems((prev) =>
            (prev ?? []).map((i) => (i.id === item.id ? next : i))
          );
          onUse(`Использовано: ${item.name}`);
        } else {
          // Молчать нельзя: игрок нажал, счётчик не изменился — и он не
          // знает, выпито зелье или нет.
          toast.error("Не удалось списать из сумки");
        }
      } catch {
        toast.error("Не удалось списать из сумки");
      } finally {
        setBusy(null);
      }
    },
    [busy, onUse]
  );

  const potions = (items ?? []).filter(
    (i) => i.category === "potion" && i.quantity > 0
  );
  if (potions.length === 0) return null;

  return (
    <section className="pb-3">
      <div className="t-rubric mb-2.5" style={{ color: "var(--text-muted)" }}>
        Зелья и эликсиры
      </div>
      <div className="flex flex-wrap gap-2.5">
        {potions.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => use(item)}
            disabled={busy === item.id}
            aria-label={`Использовать: ${item.name}`}
            className="tap-target flex items-center gap-2 rounded-full px-4 t-caption font-semibold disabled:opacity-50"
            style={{ background: "rgba(255,255,255,.08)", color: "var(--text-primary)" }}
          >
            <FlaskConical className="h-[17px] w-[17px]" />
            {item.name}
            <span style={{ color: "var(--text-muted)" }}>×{item.quantity}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
