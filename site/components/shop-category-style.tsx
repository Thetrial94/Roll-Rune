/*
 * Без «use client»: карта разбирается и на сервере (карточка предмета —
 * серверный компонент), и в браузере. С директивой значки приезжали на
 * сервер ссылками на клиентские компоненты, и сборка падала на первой же
 * карточке: «Element type is invalid … got: undefined».
 */
import {
  Backpack,
  FlaskRound,
  Gem,
  Package,
  ScrollText,
  Shield,
  Shirt,
  Skull,
  Sparkles,
  Swords,
  Wand2,
} from "lucide-react";

import type { ShopCategory } from "@/lib/data";

/**
 * Значок и цвет разряда — в одном месте.
 *
 * Три файла держали по своей копии этих карт: витрина, карточка предмета и
 * кнопка «в сумку». Пока разрядов было семь, это просто дублировалось; на
 * одиннадцати любая правка означала бы три одинаковые правки, и одну из них
 * забыли бы. В `lib/data.ts` вдобавок лежала четвёртая карта — с адресами
 * вида `/weapon-icon`, которых нет: она не вызывалась ниоткуда и удалена.
 *
 * Цвета берутся из палитры темы, а не из радуги: раньше у каждого разряда был
 * свой градиент, и в тёмной теме карточка меча начиналась с ярко-красного
 * квадрата, которого нет больше нигде в приложении.
 */
export const SHOP_CATEGORY_ICON: Record<ShopCategory, typeof Swords> = {
  weapon: Swords,
  armor: Shield,
  gear: Backpack,
  alchemical: FlaskRound,
  poison: Skull,
  talisman: Sparkles,
  scroll: ScrollText,
  potion: Package,
  "magic-item": Wand2,
  clothing: Shirt,
  artifact: Gem,
};

/** Плашка разряда на карточке предмета. */
export const SHOP_CATEGORY_TINT: Record<ShopCategory, string> = {
  weapon: "bg-destructive/12 text-destructive",
  armor: "bg-chart-3/12 text-chart-3",
  gear: "bg-muted text-muted-foreground",
  alchemical: "bg-chart-2/12 text-chart-2",
  poison: "bg-chart-5/12 text-chart-5",
  talisman: "bg-accent/12 text-accent",
  scroll: "bg-chart-1/12 text-chart-1",
  potion: "bg-primary/12 text-primary",
  "magic-item": "bg-chart-4/12 text-chart-4",
  clothing: "bg-chart-1/12 text-chart-1",
  artifact: "bg-chart-5/12 text-chart-5",
};

/** Выбранная вкладка разряда в витрине. */
export const SHOP_CATEGORY_TAB: Record<ShopCategory, string> = {
  weapon: "data-[active=true]:bg-destructive data-[active=true]:text-white",
  armor: "data-[active=true]:bg-chart-3 data-[active=true]:text-white",
  gear: "data-[active=true]:bg-foreground data-[active=true]:text-background",
  alchemical: "data-[active=true]:bg-chart-2 data-[active=true]:text-white",
  poison: "data-[active=true]:bg-chart-5 data-[active=true]:text-white",
  talisman: "data-[active=true]:bg-accent data-[active=true]:text-white",
  scroll: "data-[active=true]:bg-chart-1 data-[active=true]:text-white",
  potion: "data-[active=true]:bg-primary data-[active=true]:text-white",
  "magic-item": "data-[active=true]:bg-chart-4 data-[active=true]:text-white",
  clothing: "data-[active=true]:bg-chart-1 data-[active=true]:text-white",
  artifact: "data-[active=true]:bg-chart-5 data-[active=true]:text-white",
};

/**
 * Порядок разрядов в витрине: сначала то, что покупают чаще и с первого
 * уровня, магические предметы и артефакты — в конце.
 */
export const SHOP_CATEGORY_ORDER: ShopCategory[] = [
  "weapon",
  "armor",
  "gear",
  "alchemical",
  "poison",
  "talisman",
  "scroll",
  "potion",
  "magic-item",
  "clothing",
  "artifact",
];
