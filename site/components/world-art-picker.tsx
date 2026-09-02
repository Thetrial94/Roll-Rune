"use client";

/**
 * Выбор лица для записи справочника.
 *
 * Показывается на странице расы, класса или существа. Галерея та же, что у
 * портрета персонажа и у фишки мастера: весь набор, поиск по названию. Выбор
 * запоминается за записью, а не за картинкой, поэтому «Гоблины» и «Гоблин»
 * из бестиария могут смотреть разными лицами.
 */

import { useMemo, useState } from "react";
import { Images, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { tokenArtLabel, tokenArtUrl } from "@/lib/token-art";
import { worldArtOptions } from "@/lib/world-art";
import { setWorldArt } from "@/lib/world-art-store";
import { useWorldArt } from "@/lib/use-world-art";

export default function WorldArtPicker({
  category,
  slug,
  name,
}: {
  category: string;
  slug: string;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const art = useWorldArt();

  // Предлагаем только подходящее: в карточке народа — лица этого народа, в
  // карточке ремесла — это ремесло у разных народов, в бестиарии — существ.
  const gallery = useMemo(
    () =>
      worldArtOptions(category, slug)
        .map((key) => ({ key, label: tokenArtLabel(key) }))
        .sort((a, b) => a.label.localeCompare(b.label, "ru")),
    [category, slug],
  );
  const found = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return gallery;
    return gallery.filter((item) => item.label.toLowerCase().includes(needle));
  }, [gallery, query]);

  const current = art.key(category, slug);
  const chosen = art.chosen(category, slug);

  // Менять нечего — и кнопки быть не должно: у богов и мест лиц не бывает.
  if (gallery.length === 0) return null;

  return (
    <div data-testid="world-art-picker" className="mt-2">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          aria-label={`Изменить лицо: ${name}`}
          onClick={() => setOpen((v) => !v)}
          className="h-8 t-caption"
        >
          <Images className="mr-1.5 h-4 w-4" />
          {open ? "Свернуть выбор" : "Изменить лицо"}
        </Button>
        {chosen && (
          <Button
            size="sm"
            variant="outline"
            aria-label="Вернуть лицо по умолчанию"
            onClick={() => setWorldArt(category, slug, null)}
            className="h-8 t-caption"
          >
            <RotateCcw className="mr-1.5 h-4 w-4" />
            Как было
          </Button>
        )}
      </div>

      <p className="mt-1.5 t-caption text-muted-foreground">
        {chosen
          ? `Лицо выбрано вручную: ${tokenArtLabel(current!)}.`
          : current
            ? `Лицо по умолчанию: ${tokenArtLabel(current)}.`
            : "Лица для этой записи нет — показывается заглушка."}
      </p>

      {open && (
        <div className="mt-2 rounded-xl border p-2">
          <Input
            aria-label="Поиск лица"
            placeholder="Поиск по названию"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mb-2 h-8 t-caption"
          />
          <div className="grid max-h-72 grid-cols-4 gap-2 overflow-auto sm:grid-cols-6">
            {found.map((item) => (
              <button
                key={item.key}
                type="button"
                title={item.label}
                aria-label={`Лицо: ${item.label}`}
                onClick={() => {
                  setWorldArt(category, slug, item.key);
                  setOpen(false);
                }}
                className={`overflow-hidden rounded-full border-2 ${
                  current === item.key ? "border-primary" : "border-transparent"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tokenArtUrl(item.key)}
                  alt={item.label}
                  className="aspect-square w-full rounded-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
