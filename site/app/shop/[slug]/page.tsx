import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Swords,
  Shield,
  Wand2,
  FlaskConical,
  Package,
  Shirt,
  Gem,
  ScrollText,
  Users,
} from "lucide-react";

import { Screen, Section } from "@/components/screen";
import {
  DetailBack,
  DetailHeader,
  StatStrip,
  StatTile,
} from "@/components/detail-header";
import {
  shopData,
  shopCategoryLabels,
  characterClassLabels,
  type ShopCategory,
} from "@/lib/data";
import { DetailRuneSelector } from "@/components/detail-rune-selector";
import { formatBulk } from "@/lib/bulk";

const categoryIconMap: Record<ShopCategory, typeof Swords> = {
  weapon: Swords,
  armor: Shield,
  "magic-item": Wand2,
  potion: FlaskConical,
  consumable: Package,
  clothing: Shirt,
  artifact: Gem,
};

/**
 * Плашка категории берёт цвета из палитры темы, а не из радуги.
 *
 * Раньше здесь был свой градиент на каждую категорию — красный, синий,
 * фиолетовый, розовый, — и в тёмной теме карточка меча начиналась с ярко-
 * красного квадрата, которого нет больше нигде в приложении.
 */
const categoryTint: Record<ShopCategory, string> = {
  weapon: "bg-destructive/12 text-destructive",
  armor: "bg-chart-3/12 text-chart-3",
  "magic-item": "bg-chart-4/12 text-chart-4",
  potion: "bg-primary/12 text-primary",
  consumable: "bg-accent/12 text-accent",
  clothing: "bg-chart-1/12 text-chart-1",
  artifact: "bg-chart-5/12 text-chart-5",
};

export function generateStaticParams() {
  return shopData.map((item) => ({ slug: item.slug }));
}

export default async function ShopItemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const item = shopData.find((i) => i.slug === slug);
  if (!item) {
    notFound();
  }

  const Icon = categoryIconMap[item.category];

  return (
    <Screen width="wide" ambient>
      <DetailBack href="/shop">Назад в магазин</DetailBack>

      <DetailHeader
        badge={shopCategoryLabels[item.category]}
        title={item.name}
        subtitle={item.shortDescription}
        visual={
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${categoryTint[item.category]}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        }
      />

      {/* Цена, уровень и объём — то, ради чего сюда заходят. Раньше они лежали
          в столбце справа, а на телефоне этот столбец уезжал под всё описание,
          и цену приходилось искать прокруткой. */}
      <StatStrip>
        <StatTile label="Цена" value={item.price} />
        {/* Уровень 0 — это уровень: у обычного меча он такой по правилам,
            и прочерк на его месте читался как «неизвестно». */}
        <StatTile label="Уровень" value={item.level} />
        <StatTile label="Объём" value={formatBulk(item.bulkTenths)} />
      </StatStrip>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem] lg:items-start">
        {/* Кнопка «В инвентарь» и руны — на телефоне сразу под числами, а не
            в конце страницы. */}
        <div className="space-y-4 max-lg:order-first lg:col-start-2 lg:row-start-1">
          <Section>
            <DetailRuneSelector item={item} />
          </Section>
        </div>

        <div className="space-y-4 lg:col-start-1 lg:row-start-1">
          <Section title="Описание" icon={ScrollText}>
            <p className="t-body whitespace-pre-line text-foreground/85">
              {item.description}
            </p>
            {item.requirements && (
              <p className="mt-3 border-t border-border pt-3 t-caption text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Требования:{" "}
                </span>
                {item.requirements}
              </p>
            )}
          </Section>

          <Section title="Подходит классам" icon={Users}>
            <div className="flex flex-wrap gap-2">
              {item.compatibleClasses.map((cls) => (
                <span
                  key={cls}
                  className="inline-flex items-center rounded-full border border-border bg-accent/10 px-3 py-1 t-caption font-medium text-accent"
                >
                  {characterClassLabels[cls]}
                </span>
              ))}
            </div>
          </Section>

          <Link
            href="/shop"
            className="tap-mini inline-flex items-center gap-1.5 t-caption font-medium text-accent hover:underline"
          >
            Все {shopData.length} предметов каталога
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </Screen>
  );
}
