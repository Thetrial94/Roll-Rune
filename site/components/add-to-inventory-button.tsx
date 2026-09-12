"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ShoppingCart, Loader2 } from "lucide-react";

import {
  type ShopItem,
  type RuneSelections,
  buildRuneName,
} from "@/lib/data";
import { purchasePayload } from "@/lib/shop-purchase";

export function AddToInventoryButton({
  item,
  runes,
}: {
  item: ShopItem;
  runes?: RuneSelections;
}) {
  const [loading, setLoading] = useState(false);

  async function handleAdd(e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();
    setLoading(true);
    try {
      const name = runes
        ? buildRuneName(item.name, runes, item.category)
        : item.name;

      const res = await fetch("/api/shop/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(purchasePayload(item, runes)),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Ошибка добавления");
      }

      toast.success(`${name} добавлен в инвентарь`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка добавления");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleAdd}
      disabled={loading}
      // Подпись с названием: у кнопки было только слово «В инвентарь», и на
      // экране их столько же, сколько предметов, — ни читалке, ни проверке
      // не отличить одну от другой.
      aria-label={`Добавить в инвентарь: ${item.name}`}
      className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 t-caption font-medium text-white transition-colors hover:bg-accent/90 disabled:opacity-50 max-sm:min-h-[44px]"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <ShoppingCart className="h-3.5 w-3.5" />
      )}
      {loading ? "Добавление..." : "В инвентарь"}
    </button>
  );
}
