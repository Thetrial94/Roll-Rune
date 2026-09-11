import { ShoppingBag } from "lucide-react";

import ShopBrowser from "@/components/shop-browser";
import { Screen, ScreenHeader } from "@/components/screen";

export default function ShopPage() {
  return (
    <Screen width="wide" ambient>
      <ScreenHeader
        size="hero"
        icon={ShoppingBag}
        title="Магазин"
        subtitle="Оружие, броня, одежда, снаряжение, зелья, алхимия, яды, талисманы, свитки, магические предметы и артефакты"
      />
      <ShopBrowser />
    </Screen>
  );
}
