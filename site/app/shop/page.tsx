import { ShoppingBag } from "lucide-react";

import ShopBrowser from "@/components/shop-browser";

export default function ShopPage() {
  return (
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-8 sm:py-16">
        <div className="mx-auto max-w-3xl text-center space-y-4">
          <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-xl bg-gradient-to-br from-amber-600 to-orange-600 shadow-lg shadow-amber-700/20">
            <ShoppingBag className="h-7 w-7 sm:h-8 sm:w-8 text-amber-50" />
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight bg-gradient-to-br from-amber-800 via-orange-700 to-amber-600 bg-clip-text text-transparent">
            Магазин
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
            Оружие, броня, магические предметы, зелья и расходники
          </p>
        </div>

        <div className="mx-auto mt-8 sm:mt-12 max-w-5xl">
          <ShopBrowser />
        </div>
      </div>
    </div>
  );
}
