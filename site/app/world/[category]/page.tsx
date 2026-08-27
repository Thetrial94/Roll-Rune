import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import {
  worldData,
  categoryColors,
  sortEntriesAlphabetically,
  type WorldCategory,
} from "@/lib/data";
import WorldEntryCard from "@/components/world-entry-card";

export function generateStaticParams() {
  return worldData.map((category) => ({
    category: category.id,
  }));
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;

  const categoryInfo = worldData.find((c) => c.id === category);
  if (!categoryInfo) {
    notFound();
  }

  const catId = categoryInfo.id as WorldCategory;
  const sortedEntries = sortEntriesAlphabetically(categoryInfo.entries);

  return (
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-8 sm:py-16">
        <Link
          href="/world"
          className="group mb-6 sm:mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-amber-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Назад к категориям
        </Link>

        <div className="mx-auto max-w-3xl text-center space-y-4">
          <div
            className={`inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-xl bg-gradient-to-br ${categoryColors[catId]} shadow-lg shadow-amber-700/20`}
          >
            <span className="text-xl sm:text-2xl text-amber-50 font-bold">
              {categoryInfo.title.charAt(0)}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight bg-gradient-to-br from-amber-800 via-orange-700 to-amber-600 bg-clip-text text-transparent">
            {categoryInfo.title}
          </h1>
          <p className="text-sm sm:text-lg text-muted-foreground">
            {categoryInfo.entries.length} записей
          </p>
        </div>

        <div className="mx-auto mt-8 sm:mt-12 grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 max-w-4xl">
          {sortedEntries.map((entry, index) => (
            <WorldEntryCard
              key={entry.slug}
              entry={{
                ...entry,
                category: categoryInfo.id as WorldCategory,
                categoryTitle: categoryInfo.title,
              }}
              index={index}
              showCategory={false}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
