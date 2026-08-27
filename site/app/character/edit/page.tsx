import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pf2eCharacterSheet } from "@/components/pf2e-character-sheet";


export default function CharacterEditPage() {
  return (
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex items-center justify-between gap-4 px-1">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-br from-amber-800 via-orange-700 to-amber-600 bg-clip-text text-transparent">
                Редактирование персонажа
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">
                Редактирование листа персонажа Second Edition
              </p>
            </div>
            <Button
              render={<Link href="/character" />}
              variant="outline"
              size="lg"
              className="gap-2 shrink-0"
              nativeButton={false}
            >
              <ArrowLeft className="h-4 w-4" />
              Готово
            </Button>
          </div>
          <Pf2eCharacterSheet />
        </div>
      </div>
    </div>
  );
}
