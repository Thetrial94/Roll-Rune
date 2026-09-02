import { Backpack } from "lucide-react";

import { InventoryList } from "@/components/inventory-list";
import { EquipmentSection } from "@/components/equipment-section";
import { Screen, ScreenHeader } from "@/components/screen";

export default function InventoryPage() {
  return (
    <Screen ambient>
      <ScreenHeader
        icon={Backpack}
        title="Инвентарь"
        subtitle="Предметы, экипировка и руны"
      />
      <div className="space-y-6">
        <EquipmentSection />
        <InventoryList />
      </div>
    </Screen>
  );
}
