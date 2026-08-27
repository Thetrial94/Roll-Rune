export const metadata = {
  title: "Лицензии — Roll & Rune",
};

/**
 * Экран «Лицензии».
 *
 * Дисклеймер о неофициальном статусе + цепочка атрибуции источников.
 * Полный текст Open Game License v1.0a будет добавлен отдельным шагом
 * (издание Legacy 2019 → лицензия OGL v1.0a, не ORC).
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
          </ul>
        </section>

        <section className="rounded-2xl border border-dashed border-border bg-muted/40 p-4">
          <h2 className="t-card-title mb-2">Open Game License v1.0a</h2>
          <p className="t-caption text-muted-foreground text-pretty">
            Полный текст лицензии и раздел 15 (цепочка авторских уведомлений)
            будут добавлены отдельным шагом.
          </p>
        </section>
      </div>
    </div>
  );
}
