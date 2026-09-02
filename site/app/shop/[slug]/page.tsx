import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Swords,
  Shield,
  Wand2,
  FlaskConical,
  Package,
  Shirt,
  Gem,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <div className="min-h-full tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-8 sm:py-16">
        <Link
          href="/shop"
          className="group mb-6 sm:mb-8 inline-flex items-center gap-1 t-body text-muted-foreground hover:text-accent transition-colors"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Назад в магазин
        </Link>

        <div className="mx-auto max-w-4xl">
          <div className="grid gap-6 sm:gap-8 lg:grid-cols-[2fr_1fr]">
            <div>
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div
                  className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl ${categoryTint[item.category]}`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <Badge variant="outline" className="mb-1">
                    {shopCategoryLabels[item.category]}
                  </Badge>
                  <h1 className="t-screen-title text-tavern">
                    {item.name}
                  </h1>
                </div>
              </div>

              <Card className="ring-1 ring-border bg-card/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-accent">
                    {item.shortDescription}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-6 h-px w-full bg-gradient-to-r from-accent/40 to-transparent" />
                  <p className="t-body leading-relaxed whitespace-pre-line text-foreground/85">
                    {item.description}
                  </p>

                  {item.requirements && (
                    <div className="mt-6">
                      <h3 className="t-body font-semibold text-accent mb-2">
                        Требования
                      </h3>
                      <p className="t-body text-muted-foreground">
                        {item.requirements}
                      </p>
                    </div>
                  )}

                  <div className="mt-6">
                    <h3 className="t-body font-semibold text-accent mb-3">
                      Подходит классам
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {item.compatibleClasses.map((cls) => (
                        <span
                          key={cls}
                          className="inline-flex items-center gap-1 rounded-full bg-accent/12 px-3 py-1 t-caption font-medium text-accent"
                        >
                          {characterClassLabels[cls]}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="ring-1 ring-border bg-card/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="t-body font-semibold text-accent">
                    Характеристики
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="t-caption text-muted-foreground mb-1">Цена</p>
                    <p className="text-lg font-bold text-accent">
                      {item.price}
                    </p>
                  </div>
                  <div className="h-px w-full bg-gradient-to-r from-accent/40 to-transparent" />
                  {item.level > 0 && (
                    <>
                      <div>
                        <p className="t-caption text-muted-foreground mb-1">
                          Уровень предмета
                        </p>
                        <p className="text-base font-medium">{item.level}</p>
                      </div>
                      <div className="h-px w-full bg-gradient-to-r from-accent/40 to-transparent" />
                    </>
                  )}
                  <div>
                    <p className="t-caption text-muted-foreground mb-1">Bulk</p>
                    <p className="text-base font-medium">{formatBulk(item.bulkTenths)}</p>
                  </div>
                  <div className="h-px w-full bg-gradient-to-r from-accent/40 to-transparent" />
                  <div>
                    <p className="t-caption text-muted-foreground mb-1">
                      Категория
                    </p>
                    <Badge
                      variant="outline"
                      className="inline-flex items-center gap-1"
                    >
                      <Icon className="h-3 w-3" />
                      {shopCategoryLabels[item.category]}
                    </Badge>
                  </div>
                  <div className="h-px w-full bg-gradient-to-r from-accent/40 to-transparent" />
                  <DetailRuneSelector item={item} />
                </CardContent>
              </Card>

              <Card className="ring-1 ring-border bg-card/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="t-body font-semibold text-accent">
                    О магазине
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="t-caption text-muted-foreground">
                    Всего в каталоге магазина {shopData.length} предметов. Цены
                    указаны в золотых (зм) и серебряных (см) монетах
                    Королевства.
                  </p>
                  <div className="mt-3 h-px w-full bg-gradient-to-r from-accent/40 to-transparent" />
                  <Link
                    href="/shop"
                    className="mt-3 inline-flex items-center gap-1 t-caption text-accent hover:text-accent font-medium"
                  >
                    Смотреть все предметы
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
