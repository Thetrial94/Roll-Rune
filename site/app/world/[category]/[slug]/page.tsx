import Link from "next/link";
import { notFound } from "next/navigation";
import { worldArtUrl } from "@/lib/world-art";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  worldData,
  categoryTitles,
  categoryColors,
  type WorldCategory,
  type WorldRelatedEntry,
} from "@/lib/data";

export function generateStaticParams() {
  const params: { category: string; slug: string }[] = [];
  for (const category of worldData) {
    for (const entry of category.entries) {
      params.push({ category: category.id, slug: entry.slug });
    }
  }
  return params;
}

function RelatedLinks({
  entries,
  currentCategory,
}: {
  entries: WorldRelatedEntry[];
  currentCategory: string;
}) {
  return (
    <div className="mt-8">
      <h3 className="text-sm font-semibold text-amber-900 mb-3">
        Связанные записи
      </h3>
      <div className="flex flex-wrap gap-2">
        {entries.map((rel) => (
          <Link
            key={`${rel.category}-${rel.slug}`}
            href={`/world/${rel.category}/${rel.slug}`}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors hover:opacity-80 ${
              rel.category === currentCategory
                ? "bg-amber-100 text-amber-800"
                : "bg-orange-100 text-orange-800"
            }`}
          >
            {rel.name}
            <ExternalLink className="h-3 w-3" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export default async function EntryPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;

  const categoryInfo = worldData.find((c) => c.id === category);
  if (!categoryInfo) {
    notFound();
  }

  const entry = categoryInfo.entries.find((e) => e.slug === slug);
  if (!entry) {
    notFound();
  }

  const catId = categoryInfo.id as WorldCategory;

  return (
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-8 sm:py-16">
        <Link
          href={`/world/${categoryInfo.id}`}
          className="group mb-6 sm:mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-amber-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Назад к {categoryTitles[catId]}
        </Link>

        <div className="mx-auto max-w-4xl">
          <div className="grid gap-6 sm:gap-8 lg:grid-cols-[2fr_1fr]">
            <div>
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div
                  className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br ${categoryColors[catId]} shadow-lg shadow-amber-700/20`}
                >
                  <span className="text-base sm:text-xl text-amber-50 font-bold">
                    {entry.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <span className="inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border px-2 py-0.5 text-xs font-medium whitespace-nowrap border-border text-foreground mb-1">
                    {categoryTitles[catId]}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-br from-amber-800 via-orange-700 to-amber-600 bg-clip-text text-transparent">
                    {entry.name}
                  </h1>
                </div>
              </div>

              <Card className="ring-1 ring-amber-900/10 bg-card/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-amber-900">
                    {entry.shortDescription}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-px w-full bg-gradient-to-r from-amber-400/50 via-orange-400/50 to-transparent mb-6" />
                  <p className="text-base leading-relaxed text-foreground/85 whitespace-pre-line">
                    {entry.description}
                  </p>

                  {entry.relatedEntries && entry.relatedEntries.length > 0 && (
                    <RelatedLinks
                      entries={entry.relatedEntries}
                      currentCategory={categoryInfo.id}
                    />
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <div className="overflow-hidden rounded-xl ring-1 ring-amber-900/10 bg-card/95 backdrop-blur-sm">
                <img
                  src={worldArtUrl(categoryInfo.id, entry.slug) || entry.image}
                  alt={entry.name}
                  className="w-full object-cover"
                  loading="lazy"
                />
              </div>

              <Card className="ring-1 ring-amber-900/10 bg-card/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-sm font-semibold text-amber-900">
                    О категории
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    {categoryTitles[catId]} — одна из категорий справочника. Всего в этой категории{" "}
                    {categoryInfo.entries.length} записей.
                  </p>
                  <div className="mt-3 h-px w-full bg-gradient-to-r from-amber-400/50 to-transparent" />
                  <Link
                    href={`/world/${categoryInfo.id}`}
                    className="mt-3 inline-flex items-center gap-1 text-xs text-amber-700 hover:text-amber-800 font-medium"
                  >
                    Смотреть все {categoryTitles[catId].toLowerCase()}
                    <ArrowLeft className="h-3 w-3 rotate-180" />
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
