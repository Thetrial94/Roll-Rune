import { ScrollText } from "lucide-react";

import RitualsBrowser from "@/components/rituals-browser";
import { Screen, ScreenHeader, Section } from "@/components/screen";

export const metadata = {
  title: "Ритуалы — Roll & Rune",
};

/**
 * Экран «Ритуалы».
 *
 * Отдельно от «Магии» намеренно: ритуал не занимает ячейку, не привязан к
 * традиции и не требует быть заклинателем — его ведёт тот, у кого нужный
 * навык прокачан достаточно.
 */
export default function RitualsPage() {
  return (
    <Screen width="wide" ambient>
      <ScreenHeader
        size="hero"
        icon={ScrollText}
        title="Ритуалы"
        subtitle="Воскрешение, создание нежити, призыв потусторонних. Ячеек не тратят, зато требуют дней, золота и помощников"
      />

      <Section className="mb-6">
        <p className="t-body text-muted-foreground">
          Ритуал ведёт не заклинатель, а тот, у кого достаточно прокачан нужный
          навык: воину с экспертной Религией «Покаяние» доступно так же, как
          жрецу. Ведущий делает основную проверку, помощники — свои; каждый их
          успех даёт ведущему бонус, а провал — штраф. Критический провал у
          ритуалов бывает страшнее, чем неудача.
        </p>
      </Section>

      <RitualsBrowser />
    </Screen>
  );
}
