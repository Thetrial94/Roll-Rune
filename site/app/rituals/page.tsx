import { ScrollText } from "lucide-react";

import RitualsBrowser from "@/components/rituals-browser";

export const metadata = {
  title: "Ритуалы — Roll & Rune",
};

/**
 * Экран «Ритуалы».
 *
 * Отдельно от «Магии» намеренно: ритуал не занимает ячейку, не привязан к
 * традиции и не требует быть заклинателем — его ведёт тот, у кого нужный
 * навык прокачан достаточно. Воин с экспертной Религией здесь такой же
 * участник, как волшебник.
 */
export default function RitualsPage() {
  return (
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-8 sm:py-16">
        <div className="mx-auto max-w-3xl text-center space-y-4">
          <div className="inline-flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-xl bg-gradient-to-br from-amber-600 to-orange-600 shadow-lg shadow-amber-700/20">
            <ScrollText className="h-7 w-7 sm:h-8 sm:w-8 text-amber-50" />
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight bg-gradient-to-br from-amber-800 via-orange-700 to-amber-600 bg-clip-text text-transparent">
            Ритуалы
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
            Воскрешение, создание нежити, призыв потусторонних. Ячеек не тратят,
            зато требуют дней, золота и помощников
          </p>
        </div>

        <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-border bg-card/80 p-4 text-sm text-muted-foreground">
          Ритуал ведёт не заклинатель, а тот, у кого достаточно прокачан нужный
          навык: воину с экспертной Религией «Покаяние» доступно так же, как
          жрецу. Ведущий делает основную проверку, помощники — свои; каждый их
          успех даёт ведущему бонус, а провал — штраф. Критический провал у
          ритуалов бывает страшнее, чем неудача.
        </div>

        <div className="mx-auto mt-8 sm:mt-12 max-w-5xl">
          <RitualsBrowser />
        </div>
      </div>
    </div>
  );
}
