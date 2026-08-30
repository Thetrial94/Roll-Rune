import { OGL_NOTICES, OGL_TEXT, OGL_VERSION } from "@/lib/ogl";

export const metadata = {
  title: "Лицензии — Roll & Rune",
};

/**
 * Экран «Лицензии».
 *
 * Дисклеймер о неофициальном статусе, цепочка атрибуции источников и дословный
 * текст Open Game License v1.0a: приложение распространяет Open Game Content,
 * а пункт 10 самой лицензии требует прикладывать её копию. Текст лежит в
 * сборке (lib/ogl.ts), поэтому открывается и без сети — в настольной версии
 * и на телефоне.
 */
export default function LicensesPage() {
  return (
    <div className="min-h-[calc(100vh-9rem)]">
      <div className="container mx-auto max-w-3xl px-4 py-8 pb-tabbar space-y-6">
        <header className="space-y-1">
          <h1 className="t-screen-title text-2xl font-bold">Лицензии</h1>
          <p className="t-body text-muted-foreground">
            Правовая информация, источники и лицензии на используемый материал.
          </p>
        </header>

        <section className="rounded-2xl border-2 border-accent/40 bg-accent/5 p-4">
          <h2 className="t-card-title mb-2">Неофициальное приложение</h2>
          <p className="t-body text-pretty">
            Roll &amp; Rune — неофициальный помощник для настольной ролевой игры
            второй редакции. Приложение не одобрено, не спонсировано и никак не
            связано с Paizo Inc.
          </p>
          <p className="t-body mt-2 text-pretty">
            Unofficial companion for a Second Edition fantasy RPG. Not
            affiliated with, endorsed, sponsored, or approved by Paizo Inc.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="t-card-title mb-2">Состав материала</h2>
          <p className="t-body text-pretty">
            Приложение использует только игровую механику (Open Game Content):
            характеристики, владения, спасброски, статблоки существ, заклинания,
            предметы и руны. Именованные персонажи, боги, локации, организации и
            любой сеттинг-лор в базу данных не включены.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="t-card-title mb-3">Источники и атрибуция</h2>
          <ul className="t-body space-y-2 list-disc pl-5">
            <li>
              Игровая механика — Open Game Content, используемый по условиям
              Open Game License v1.0a.
            </li>
            <li>
              Иконки — набор game-icons.net, лицензия Creative Commons BY 3.0
              (с сохранением указания авторства).
            </li>
            <li>
              Издание правил: Legacy (2019). Лицензия — OGL v1.0a. Материал по
              ORC / Community Use Policy в билд не включён.
            </li>
            <li>
              Шрифт выгрузок в PDF — DejaVu Sans (по мотивам Bitstream Vera,
              свободная лицензия с сохранением указания авторства).
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="t-card-title mb-2">
            Раздел 15: цепочка авторских уведомлений
          </h2>
          <p className="t-body mb-2 text-pretty">
            Уведомление каждого источника Open Game Content, который вошёл в
            приложение:
          </p>
          <ul className="t-body space-y-1 list-disc pl-5">
            {OGL_NOTICES.map((notice) => (
              <li key={notice} className="text-pretty">
                {notice}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="t-card-title mb-2">
            Open Game License v{OGL_VERSION}
          </h2>
          <p className="t-caption mb-3 text-muted-foreground text-pretty">
            Дословный текст лицензии. По её десятому пункту копия прикладывается
            к каждой копии Open Game Content, поэтому текст лежит в самой
            программе и открывается без сети.
          </p>
          <pre
            data-testid="ogl-text"
            className="max-h-[28rem] overflow-auto whitespace-pre-wrap rounded-xl bg-muted/50 p-3 text-[12.5px] leading-relaxed font-sans"
          >
            {OGL_TEXT}
          </pre>
        </section>
      </div>
    </div>
  );
}
