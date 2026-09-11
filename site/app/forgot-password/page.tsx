"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Mail, ArrowLeft, ShieldCheck } from "lucide-react";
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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  // В офлайне письма слать некому: сервер возвращает ссылку, показываем её тут.
  const [localLink, setLocalLink] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const toastId = toast.loading("Отправка запроса...");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Ошибка");
      }

      setSent(true);
      if (typeof data.resetToken === "string") {
        setLocalLink(`/reset-password?token=${encodeURIComponent(data.resetToken)}`);
        toast.success("Ссылка для смены пароля готова", { id: toastId });
      } else {
        toast.success("Письмо со ссылкой отправлено", { id: toastId });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка", {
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
          <div className="flex justify-center mb-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
              <ShieldCheck className="h-6 w-6 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">Восстановление пароля</CardTitle>
          <CardDescription>
            {sent
              ? localLink
                ? "Ссылка готова"
                : "Проверьте вашу почту"
              : "Введите email, и мы отправим ссылку для сброса пароля"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30">
                <Mail className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              {localLink ? (
                <div className="space-y-2">
                  <p className="t-body text-muted-foreground">
                    Приложение работает без сервера, поэтому письмо отправлять
                    некуда. Ссылка для смены пароля — здесь:
                  </p>
                  <Link
                    href={localLink}
                    className="inline-block t-body font-medium text-primary hover:underline"
                    data-testid="local-reset-link"
                  >
                    Задать новый пароль
                  </Link>
                </div>
              ) : (
                <p className="t-body text-muted-foreground">
                  Если аккаунт с таким email существует, мы отправили ссылку для
                  сброса пароля. Проверьте вашу почту.
                </p>
              )}
              <div className="pt-2">
                <Link
                  href="/login"
                  className="tap-mini inline-flex items-center t-body text-primary hover:underline"
                >
                  Вернуться к входу
                </Link>
              </div>
            </div>
          ) : (
            <>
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
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Отправка..." : "Отправить ссылку"}
                </Button>
              </form>
              <div className="mt-4 text-center">
                <Link
                  href="/login"
                  className="tap-mini inline-flex items-center t-body text-muted-foreground hover:text-primary"
                >
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Вернуться к входу
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
