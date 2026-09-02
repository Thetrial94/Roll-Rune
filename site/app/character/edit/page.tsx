import Link from "next/link";
import { ArrowLeft, SquarePen } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Pf2eCharacterSheet } from "@/components/pf2e-character-sheet";
import { Screen, ScreenHeader } from "@/components/screen";

export default function CharacterEditPage() {
  return (
    <Screen width="wide" ambient>
      <ScreenHeader
        icon={SquarePen}
        title="Редактирование"
        subtitle="Изменения сохраняются сами"
        actions={
          <Button
            render={<Link href="/character" />}
            variant="outline"
            className="gap-2"
            nativeButton={false}
          >
            <ArrowLeft className="h-4 w-4" />
            Готово
          </Button>
        }
      />
      <Pf2eCharacterSheet />
    </Screen>
  );
}
