"use client";

/**
 * Картинка записи справочника с выбором лица.
 *
 * Страница записи собирается заранее, при сборке, а выбор лица живёт в
 * устройстве — поэтому картинка вынесена в отдельный клиентский кусок.
 */

import WorldArtPicker from "@/components/world-art-picker";
import { useWorldArt } from "@/lib/use-world-art";

export default function WorldEntryImage({
  category,
  slug,
  name,
  fallback,
}: {
  category: string;
  slug: string;
  name: string;
  /** Цветная заглушка: показываем, пока лица нет. */
  fallback: string;
}) {
  const art = useWorldArt();
  const url = art.url(category, slug);

  return (
    <div>
      <div className="overflow-hidden rounded-xl ring-1 ring-amber-900/10 bg-card/95 backdrop-blur-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url || fallback}
          alt={name}
          className="w-full object-cover"
          loading="lazy"
        />
      </div>
      <WorldArtPicker category={category} slug={slug} name={name} />
    </div>
  );
}
