import { User } from "lucide-react";

import { CharacterTabs } from "@/components/character-tabs";
import { Screen, ScreenHeader } from "@/components/screen";

export default function CharacterPage() {
  return (
    <Screen width="wide" ambient>
      <ScreenHeader
        icon={User}
        title="Лист персонажа"
        subtitle="Полный лист персонажа Second Edition"
      />
      <CharacterTabs />
    </Screen>
  );
}
