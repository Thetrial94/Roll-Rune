import { CharacterTabs } from "@/components/character-tabs";


export default function CharacterPage() {
  return (
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="space-y-1 px-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-br from-amber-800 via-orange-700 to-amber-600 bg-clip-text text-transparent">
              Лист персонажа
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Полный лист персонажа Second Edition
            </p>
          </div>
          <CharacterTabs />
        </div>
      </div>
    </div>
  );
}
