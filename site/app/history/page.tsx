import { CharacterHistoryView } from "@/components/character-history";


export default function HistoryPage() {
  return (
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="space-y-1 px-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-br from-amber-800 via-orange-700 to-amber-600 bg-clip-text text-transparent">
              История персонажа
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Биография, прошлое, планы и текущие квесты вашего героя
            </p>
          </div>
          <CharacterHistoryView />
        </div>
      </div>
    </div>
  );
}
