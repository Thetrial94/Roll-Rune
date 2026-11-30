"use client";

import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { WorldEntry, WorldCategory } from "@/lib/data";
import { useFavorites } from "@/lib/use-favorites";
import { useWorldArt } from "@/lib/use-world-art";

interface WorldEntryCardProps {
  entry: WorldEntry & { category: WorldCategory; categoryTitle: string };
  index?: number;
  showCategory?: boolean;
}

export default function WorldEntryCard({
  entry,
  index: _index,
  showCategory = true,
}: WorldEntryCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const key = `${entry.category}/${entry.slug}`;
  const fav = isFavorite(key);
  // Портрет из набора: свой выбор мастера, иначе подбор по умолчанию.
  // Заглушка остаётся для богов, мест и тех, кого ещё не нарисовали.
  const art = useWorldArt().url(entry.category, entry.slug);

  return (
    <div className="group relative animate-in fade-in slide-in-from-bottom-4 duration-500">
      <button
        onClick={(e) => {
          e.preventDefault();
          toggleFavorite(key);
        }}
        className={cn(
          "absolute top-2 right-2 z-10 h-8 w-8 flex items-center justify-center rounded-full transition-all",
          "hover:bg-accent/10 hover:scale-110",
          fav
            ? "text-accent drop-shadow-[0_0_6px_hsl(var(--accent)/0.5)]"
            : "text-muted-foreground/40 hover:text-accent"
        )}
        aria-label={fav ? "Убрать из избранного" : "Добавить в избранное"}
      >
        <Star className={cn("h-4 w-4", fav && "fill-accent")} />
      </button>
      {/* Карточки в сетке одной высоты: колонка с растущим описанием, иначе
          соседи в ряду разъезжаются по нижнему краю. */}
      <Link href={`/world/${entry.category}/${entry.slug}`} className="block h-full">
        <Card className="card-hover flex h-full flex-col ring-1 ring-border bg-card/95 backdrop-blur-sm overflow-hidden">
          <div className="aspect-[3/2] bg-muted overflow-hidden">
            <Image
              unoptimized
              width={600}
              height={400}
              src={art || entry.image}
              alt={entry.name}
              className={cn(
                "h-full w-full object-cover transition-transform duration-300 group-hover:scale-105",
                // Портрет квадратный, а карточка шире: держим кадр по лицу,
                // иначе широкая рамка срезает голову.
                art && "object-[50%_28%]",
              )}
              loading="lazy"
            />
          </div>
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                {showCategory && (
                  <Badge variant="outline" className="t-caption">
                    {entry.categoryTitle}
                  </Badge>
                )}
                <CardTitle className="text-base font-semibold text-foreground leading-tight">
                  {entry.name}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1">
            <p className="t-caption text-muted-foreground line-clamp-2">
              {entry.shortDescription}
            </p>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}
