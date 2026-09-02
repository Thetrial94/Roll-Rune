import { BookOpen } from "lucide-react";

import WorldBrowser from "@/components/world-browser";
import { Screen, ScreenHeader } from "@/components/screen";

export default function WorldPage() {
  return (
    <Screen width="wide" ambient>
      <ScreenHeader
        size="hero"
        icon={BookOpen}
        title="Информация о мире"
        subtitle="Народы, классы, боги, локации и бестиарий"
      />
      <WorldBrowser />
    </Screen>
  );
}
