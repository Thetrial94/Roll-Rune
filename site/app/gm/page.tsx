import Link from "next/link";
import { GmActiveCampaignCard } from "@/components/gm-active-campaign-card";
import {
  Swords,
  Skull,
  NotebookText,
  Search,
  BookOpen,
  Dices,
  ArrowRight,
} from "lucide-react";

export const metadata = { title: "Мастер — Roll & Rune" };

const quickActions = [
  {
    href: "/encounter",
    icon: Swords,
    title: "Собрать столкновение",
    text: "Бюджет опыта по уровню и размеру группы, шаблоны, Elite и Weak.",
  },
  {
    href: "/encounter/run",
    icon: Skull,
    title: "Запустить трекер",
    text: "Очередь инициативы, хиты, состояния. Переживает перезапуск программы.",
  },
  {
    href: "/notes",
    icon: NotebookText,
    title: "Заметки",
    text: "Записи по игре: NPC, локации, сюжет, планы на следующую сессию.",
  },
  {
    href: "/world/bestiary",
    icon: BookOpen,
    title: "Бестиарий",
    text: "Существа со статблоками — источник для столкновений.",
  },
  {
    href: "/search",
    icon: Search,
    title: "Сквозной поиск",
    text: "Заклинания, предметы, черты и существа в одном поле.",
  },
  {
    href: "/development",
    icon: Dices,
    title: "Справочник черт",
    text: "Пригодится, когда игрок спрашивает про свои опции прямо за столом.",
  },
];

export default function GmDashboardPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Режим мастера</h1>
          <p className="text-muted-foreground">
            Подготовка к играм и ведение стола. Переключиться обратно на лист
            персонажа можно в правом верхнем углу.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Что можно сделать сейчас
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group rounded-xl border bg-card p-5 transition-colors hover:border-primary hover:bg-accent/30"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold">
                    {action.title}
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-70" />
                  </div>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {action.text}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Текущая кампания
          </h2>
          <GmActiveCampaignCard />
        </section>
      </div>
    </div>
  );
}
