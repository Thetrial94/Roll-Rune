"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CharacterSheetView } from "@/components/character-sheet-view";
import { CharacterChangeLog } from "@/components/character-change-log";
import { FileText, History } from "lucide-react";

export function CharacterTabs() {
  return (
    <Tabs defaultValue="sheet">
      <TabsList className="mb-6">
        <TabsTrigger value="sheet" className="flex items-center gap-2">
          <FileText className="h-4 w-4" />
          Лист персонажа
        </TabsTrigger>
        <TabsTrigger value="history" className="flex items-center gap-2">
          <History className="h-4 w-4" />
          История изменений
        </TabsTrigger>
      </TabsList>
      <TabsContent value="sheet">
        <CharacterSheetView />
      </TabsContent>
      <TabsContent value="history">
        <CharacterChangeLog />
      </TabsContent>
    </Tabs>
  );
}
