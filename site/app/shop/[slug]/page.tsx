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

const categoryGradients: Record<ShopCategory, string> = {
  weapon: "from-red-600 to-red-700",
  armor: "from-blue-600 to-blue-700",
  "magic-item": "from-purple-600 to-purple-700",
  potion: "from-green-600 to-green-700",
  consumable: "from-amber-600 to-amber-700",
  clothing: "from-pink-600 to-pink-700",
  artifact: "from-yellow-600 to-yellow-700",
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
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-8 sm:py-16">
        <Link
          href="/shop"
          className="group mb-6 sm:mb-8 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-amber-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Назад в магазин
        </Link>

        <div className="mx-auto max-w-4xl">
          <div className="grid gap-6 sm:gap-8 lg:grid-cols-[2fr_1fr]">
            <div>
              <div className="flex items-center gap-3 mb-4 sm:mb-6">
                <div
                  className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br ${categoryGradients[item.category]} shadow-lg shadow-amber-700/20`}
                >
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-amber-50" />
                </div>
                <div>
                  <Badge variant="outline" className="mb-1">
                    {shopCategoryLabels[item.category]}
                  </Badge>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-br from-amber-800 via-orange-700 to-amber-600 bg-clip-text text-transparent">
                    {item.name}
                  </h1>
                </div>
              </div>

              <Card className="ring-1 ring-amber-900/10 bg-card/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-amber-900 dark:text-amber-300">
                    {item.shortDescription}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-px w-full bg-gradient-to-r from-amber-400/50 via-orange-400/50 to-transparent mb-6" />
                  <p className="text-base leading-relaxed text-foreground/85 whitespace-pre-line">
                    {item.description}
                  </p>

                  {item.requirements && (
                    <div className="mt-6">
                      <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-300 mb-2">
                        Требования
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {item.requirements}
                      </p>
                    </div>
                  )}

                  <div className="mt-6">
                    <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-300 mb-3">
                      Подходит классам
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {item.compatibleClasses.map((cls) => (
                        <span
                          key={cls}
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium bg-orange-100 dark:bg-orange-950 text-orange-800 dark:text-orange-300"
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
              <Card className="ring-1 ring-amber-900/10 bg-card/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-sm font-semibold text-amber-900 dark:text-amber-300">
                    Характеристики
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Цена</p>
                    <p className="text-lg font-bold text-amber-700 dark:text-amber-400">
                      {item.price}
                    </p>
                  </div>
                  <div className="h-px w-full bg-gradient-to-r from-amber-400/50 to-transparent" />
                  {item.level > 0 && (
                    <>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">
                          Уровень предмета
                        </p>
                        <p className="text-base font-medium">{item.level}</p>
                      </div>
                      <div className="h-px w-full bg-gradient-to-r from-amber-400/50 to-transparent" />
                    </>
                  )}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Bulk</p>
                    <p className="text-base font-medium">{formatBulk(item.bulkTenths)}</p>
                  </div>
                  <div className="h-px w-full bg-gradient-to-r from-amber-400/50 to-transparent" />
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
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
                  <div className="h-px w-full bg-gradient-to-r from-amber-400/50 to-transparent" />
                  <DetailRuneSelector item={item} />
                </CardContent>
              </Card>

              <Card className="ring-1 ring-amber-900/10 bg-card/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-sm font-semibold text-amber-900 dark:text-amber-300">
                    О магазине
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    Всего в каталоге магазина {shopData.length} предметов. Цены
                    указаны в золотых (зм) и серебряных (см) монетах
                    Королевства.
                  </p>
                  <div className="mt-3 h-px w-full bg-gradient-to-r from-amber-400/50 to-transparent" />
                  <Link
                    href="/shop"
                    className="mt-3 inline-flex items-center gap-1 text-xs text-amber-700 hover:text-amber-800 font-medium"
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
