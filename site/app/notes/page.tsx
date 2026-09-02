import { NotebookText } from "lucide-react";

import { NotesList } from "@/components/notes-list";
import { Screen, ScreenHeader } from "@/components/screen";

export default function NotesPage() {
  return (
    <Screen ambient>
      <ScreenHeader
        icon={NotebookText}
        title="Заметки"
        subtitle="Личные записи по игре"
      />
      <NotesList />
    </Screen>
  );
}
