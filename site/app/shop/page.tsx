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
        subtitle="Оружие, броня, магические предметы, зелья и расходники"
      />
      <ShopBrowser />
    </Screen>
  );
}
