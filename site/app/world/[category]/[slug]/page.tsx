import Link from "next/link";
import { notFound } from "next/navigation";
import WorldEntryImage from "@/components/world-entry-image";
import { ArrowRight, Link2 } from "lucide-react";

import { Screen, Section } from "@/components/screen";
import { DetailBack, DetailHeader } from "@/components/detail-header";
import {
  worldData,
  categoryTitles,
  categoryTitlesDative,
  categoryTitlesGenitive,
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

function RelatedLinks({ entries }: { entries: WorldRelatedEntry[] }) {
  return (
    <Section title="Связанные записи" icon={Link2}>
      <div className="flex flex-wrap gap-2">
        {entries.map((rel) => (
          <Link
            key={`${rel.category}-${rel.slug}`}
            href={`/world/${rel.category}/${rel.slug}`}
            className="tap-mini inline-flex items-center gap-1.5 rounded-full border border-border bg-accent/10 px-3 py-1.5 t-caption font-medium text-accent transition-colors hover:bg-accent/20"
          >
            {rel.name}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ))}
      </div>
    </Section>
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
    <Screen width="wide" ambient>
      <DetailBack href={`/world/${categoryInfo.id}`}>
        Назад к {categoryTitlesDative[catId]}
      </DetailBack>

      <DetailHeader
        badge={categoryTitles[catId]}
        title={entry.name}
        subtitle={entry.shortDescription}
        visual={
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${categoryColors[catId]}`}
          >
            <span className="text-lg font-bold text-primary-foreground">
              {entry.name.charAt(0)}
            </span>
          </div>
        }
      />

      {/* Портрет на телефоне идёт первым: лицо записи узнаётся быстрее, чем
          абзац текста, а раньше он лежал под всем описанием, за нижним краем. */}
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="space-y-4 lg:col-start-1 lg:row-start-1">
          <Section>
            <p className="t-body whitespace-pre-line text-foreground/85">
              {entry.description}
            </p>
          </Section>

          {entry.relatedEntries && entry.relatedEntries.length > 0 && (
            <RelatedLinks entries={entry.relatedEntries} />
          )}
        </div>

        <div className="space-y-3 max-lg:order-first lg:col-start-2 lg:row-start-1">
          <WorldEntryImage
            category={categoryInfo.id}
            slug={entry.slug}
            name={entry.name}
            fallback={entry.image}
          />
        </div>
      </div>

      {/* Вместо карточки «О категории», которая занимала целый блок ради
          счётчика записей, — одна строка внизу страницы. */}
      <Link
        href={`/world/${categoryInfo.id}`}
        className="tap-mini mt-4 inline-flex items-center gap-1.5 t-caption font-medium text-accent hover:underline"
      >
        Все {categoryInfo.entries.length} {categoryTitlesGenitive[catId]}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </Screen>
  );
}
