"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Что пошло не так при входе через Яндекс — по-человечески. */
const OAUTH_ERRORS: Record<string, string> = {
  "yandex-off": "Вход через Яндекс на этом сервере не настроен",
  "yandex-denied": "Вы отменили вход через Яндекс",
  "yandex-state": "Ссылка возврата устарела — попробуйте войти заново",
  "yandex-token": "Яндекс не подтвердил вход, попробуйте ещё раз",
  "yandex-profile": "Не удалось получить адрес почты из Яндекса",
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/characters";
  const oauthError = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  // Кнопка входа через Яндекс появляется, только если сервер его настроил.
  const [yandex, setYandex] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/providers")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive && data?.yandex) setYandex(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const toastId = toast.loading("Вход...");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Ошибка входа");
      }

      toast.success("Вход выполнен!", { id: toastId });
      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка входа", {
        id: toastId,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-full flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Вход</CardTitle>
          <CardDescription>Войдите в свой аккаунт</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Пароль</Label>
              <Input
                id="password"
                type="password"
                placeholder="Введите пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Вход..." : "Войти"}
            </Button>
          </form>
          {oauthError && (
            <p
              className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 t-body text-destructive"
              data-testid="login-error"
            >
              {OAUTH_ERRORS[oauthError] ?? "Не удалось войти"}
            </p>
          )}
          {yandex && (
            <>
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="t-caption text-muted-foreground">или</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <Button
                variant="outline"
                className="w-full"
                data-testid="login-yandex"
                render={<a href="/api/auth/yandex" />}
                nativeButton={false}
              >
                Войти через Яндекс
              </Button>
            </>
          )}
          <div className="text-center space-y-2 mt-4">
            <p className="t-body text-muted-foreground">
              Нет аккаунта?{" "}
              <Link href="/register" className="underline hover:text-primary">
                Зарегистрироваться
              </Link>
            </p>
            <p className="t-body">
              <Link
                href="/forgot-password"
                className="tap-mini inline-flex items-center justify-center text-muted-foreground hover:text-primary underline"
              >
                Забыли пароль?
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
