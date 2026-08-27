"use client";

/**
 * Ограда для ошибок: если экран упал, показываем понятную страницу с кнопкой,
 * а не пустое окно. Раньше сбой одного компонента уносил всё приложение —
 * браузер показывал «страница не загрузилась», и понять причину было нельзя.
 */

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorScreen({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Экран упал:", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-semibold">Что-то пошло не так</h1>
      <p className="text-sm text-muted-foreground">
        Экран не смог отрисоваться. Данные при этом не потеряны — попробуйте
        обновить. Если повторяется, вернитесь на главную и загляните сюда позже.
      </p>
      <div className="flex gap-2">
        <Button onClick={reset}>Обновить</Button>
        <Button variant="outline" render={<Link href="/" />} nativeButton={false}>
          На главную
        </Button>
      </div>
      {error.digest && (
        <p className="text-[11px] text-muted-foreground">
          Код ошибки: {error.digest}
        </p>
      )}
    </div>
  );
}
