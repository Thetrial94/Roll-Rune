import { BookOpen } from "lucide-react";

import { CharacterHistoryView } from "@/components/character-history";
import { Screen, ScreenHeader } from "@/components/screen";

export default function HistoryPage() {
  return (
    <Screen ambient>
      <ScreenHeader
        icon={BookOpen}
        title="История персонажа"
        subtitle="Биография, прошлое, планы и текущие квесты"
      />
      <CharacterHistoryView />
    </Screen>
  );
}
