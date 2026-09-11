"use client";

/**
 * Связь с сервером и синхронизация.
 *
 * Настольная и телефонная версии хранят данные у себя и работают без сети.
 * Здесь можно привязать их к серверу: тогда журнал мастера, бои, состояния и
 * наборы снаряжения будут ходить между устройствами. Обмен идёт по кнопке и
 * при открытии этого экрана — молча, ничего не ломая, если связи нет.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CloudUpload, LogOut, RefreshCw, ChevronLeft } from "lucide-react";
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
import {
  loadLink,
  saveLink,
  linkToServer,
  type ServerLink,
} from "@/lib/server-link";
import { syncOnce, describeOutcomes } from "@/lib/sync-client";
import { SYNC_KEYS, SYNC_LABELS } from "@/lib/sync-core";

export default function ServerSettingsPage() {
  const [link, setLink] = useState<ServerLink | null>(null);
  const [url, setUrl] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);

  useEffect(() => {
    const current = loadLink();
    setLink(current);
    if (current) setUrl(current.url);
  }, []);

  const sync = useCallback(async (quiet = false) => {
    setBusy(true);
    try {
      const outcomes = await syncOnce();
      const summary = describeOutcomes(outcomes);
      setLastResult(summary);
      if (!quiet) toast.success(summary);
    } finally {
      setBusy(false);
    }
  }, []);

  // При открытии экрана тихо подтягиваем изменения, если связь настроена.
  useEffect(() => {
    if (loadLink()) void sync(true);
  }, [sync]);

  async function connect() {
    setBusy(true);
    const result = await linkToServer(url, email, password);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      // Всплывающая подсказка живёт секунды, а разбираться с чужой сетью
      // приходится дольше — та же причина остаётся на экране.
      setLastResult(result.error);
      return;
    }
    setLink(result.link);
    setPassword("");
    toast.success("Устройство привязано к серверу");
    void sync();
  }

  function disconnect() {
    saveLink(null);
    setLink(null);
    setLastResult(null);
    toast.success("Связь с сервером убрана, данные остались на устройстве");
  }

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-4">
      <Link
        href="/more"
        className="tap-mini inline-flex items-center gap-1 t-body text-muted-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        Назад
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Аккаунт и синхронизация</CardTitle>
          <CardDescription>
            {link
              ? `Вход выполнен: ${link.email}. Персонажи и записи общие с сайтом и телефоном.`
              : "Приложение работает само по себе. Войдите — и персонажи станут общими: те же на сайте, на телефоне и здесь."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {link ? (
            <>
              <div className="rounded-lg border p-3 t-body">
                <div className="text-muted-foreground">Адрес сервера</div>
                <div className="break-all font-medium" data-testid="server-url">
                  {link.url}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  disabled={busy}
                  onClick={() => void sync()}
                  data-testid="sync-now"
                >
                  <RefreshCw className="mr-1.5 h-4 w-4" />
                  {busy ? "Обмен…" : "Синхронизировать"}
                </Button>
                <Button variant="outline" onClick={disconnect} disabled={busy}>
                  <LogOut className="mr-1.5 h-4 w-4" />
                  Отвязать
                </Button>
              </div>

              {lastResult && (
                <p
                  className="t-body text-muted-foreground"
                  data-testid="sync-result"
                >
                  {lastResult}
                </p>
              )}
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="server-url">Адрес сервера</Label>
                <Input
                  id="server-url"
                  placeholder="rollandrune.ru"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="server-email">Почта</Label>
                <Input
                  id="server-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="server-password">Пароль</Label>
                <Input
                  id="server-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button
                className="w-full"
                onClick={() => void connect()}
                disabled={busy || !url || !email || !password}
                data-testid="server-connect"
              >
                <CloudUpload className="mr-1.5 h-4 w-4" />
                {busy ? "Проверяем…" : "Привязать устройство"}
              </Button>

              {lastResult && (
                <p
                  className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 t-body"
                  data-testid="server-error"
                >
                  {lastResult}
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Что синхронизируется</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 t-body text-muted-foreground">
          {SYNC_KEYS.map((key) => (
            <div key={key}>· {SYNC_LABELS[key]}</div>
          ))}
          <p className="pt-2">
            Персонажи, инвентарь, заметки, история и экипировка ездят вместе с
            остальным: заведённое здесь видно на сайте и на телефоне под тем же
            аккаунтом, а стёртое исчезает у всех. Карты пока остаются на
            устройстве: в них картинки, и для них нужно отдельное хранилище.
          </p>
          <p>
            Эти пять сливаются по записям, а не целиком: правили одного
            персонажа на телефоне, другого на компьютере — сохранятся оба.
          </p>
          <p>
            Сеть при этом не обязательна: играть можно как раньше, всё лежит на
            устройстве. Обмен случается, когда связь есть.
          </p>
          <p>
            Если состояние менялось и здесь, и на другом устройстве, побеждает
            то, что изменено позже, а проигравшее сохраняется рядом и не
            пропадает.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
