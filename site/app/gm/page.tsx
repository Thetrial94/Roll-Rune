import Link from "next/link";
import { ArrowRight, LayoutDashboard } from "lucide-react";

import { GmActiveCampaignCard } from "@/components/gm-active-campaign-card";
import { NavIcon } from "@/components/nav-icon";
import { Screen, ScreenHeader, Section } from "@/components/screen";

export const metadata = { title: "Мастер — Roll & Rune" };

/**
 * Обзор мастера: не витрина возможностей, а порядок ведения игры.
 *
 * Раньше здесь лежала решётка из шести равнозначных плиток — «Собрать
 * столкновение», «Заметки», «Бестиарий», «Поиск» вперемешку. За столом мастер
 * идёт по одному и тому же пути: чей стол → что готовим → чем бьёмся → где
 * это видят игроки. Экран построен по этому пути, и шаги пронумерованы.
 */

const FLOW = [
  {
    step: "1",
    href: "/gm/campaigns",
    icon: "Users",
    title: "Кампания",
    text: "Состав группы и уровень партии. От них считается бюджет опыта.",
  },
  {
    step: "2",
    href: "/encounter",
    icon: "Swords",
    title: "Собрать бой",
    text: "Генератор по бюджету: обычный, Elite, Weak. Сохраняется в заготовки.",
  },
  {
    step: "3",
    href: "/gm/maps",
    icon: "Map",
    title: "Карта",
    text: "Поле, стены, туман войны и фишки. Едет на общий экран.",
  },
  {
    step: "4",
    href: "/encounter/run",
    icon: "Skull",
    title: "Вести бой",
    text: "Инициатива, хиты, состояния. Переживает перезапуск программы.",
  },
] as const;

const TOOLS = [
  {
    href: "/table",
    icon: "Map",
    title: "Стол игроков",
    text: "Что видят игроки: карта без ваших пометок.",
  },
  {
    href: "/gm/rolls",
    icon: "Dices",
    title: "Скрытые броски",
    text: "Бросить за игрока так, чтобы он не видел результата.",
  },
  {
    href: "/gm/reference",
    icon: "BookOpen",
    title: "Ширма",
    text: "Условия, КС по уровню, действия — правила под рукой.",
  },
  {
    href: "/gm/notes",
    icon: "NotebookText",
    title: "Записи",
    text: "NPC, зацепки, планы на следующую сессию.",
  },
  {
    href: "/world/bestiary",
    icon: "Globe",
    title: "Бестиарий",
    text: "Существа со статблоками — источник для боёв.",
  },
  {
    href: "/search",
    icon: "Search",
    title: "Поиск",
    text: "Заклинание, предмет, черта или существо в одном поле.",
  },
] as const;

export default function GmDashboardPage() {
  return (
    <Screen width="wide">
      <ScreenHeader
        icon={LayoutDashboard}
        title="Режим мастера"
        subtitle="Подготовка и ведение стола. Вернуться к своему листу — переключателем в шапке"
      />

      <div className="space-y-6">
        <GmActiveCampaignCard />

        <div>
          <h2 className="t-rubric mb-2 px-1 text-muted-foreground">
            Порядок игры
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {FLOW.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/12 t-caption font-bold text-primary">
                    {item.step}
                  </span>
                  <NavIcon
                    name={item.icon}
                    className="h-4 w-4 text-muted-foreground"
                  />
                  <span className="t-card-title flex-1">{item.title}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <p className="t-caption text-muted-foreground">{item.text}</p>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h2 className="t-rubric mb-2 px-1 text-muted-foreground">
            Под рукой
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="tap-target flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 transition-colors hover:border-primary/40"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <NavIcon name={item.icon} className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block t-card-title">{item.title}</span>
                  {/* Подпись переносится, а не обрезается: «правила под р…»
                      не объясняет, зачем сюда идти, — а объяснить это её
                      единственная работа. */}
                  <span className="block text-pretty t-caption text-muted-foreground">
                    {item.text}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>

        <Section title="Что нового для мастера">
          <p className="t-body text-muted-foreground">
            Карты и фишки едут между устройствами: подложку и аватарки видно на
            столе игроков, а не только у вас. Броски за игрока остаются
            скрытыми, пока вы сами их не покажете.
          </p>
        </Section>
      </div>
    </Screen>
  );
}
