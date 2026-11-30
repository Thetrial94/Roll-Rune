"use client";

/**
 * Аккаунт и синхронизация.
 *
 * Обмен с сервером идёт сам: через несколько секунд после правок, раз в пять
 * минут и при закрытии окна (components/sync-keeper.tsx). Поэтому здесь нет ни
 * кнопки «Синхронизировать», ни обязательного адреса сервера: он зашит в
 * приложение. Нужен один вход по почте и паролю, и дальше сервер сам продлевает
 * его при каждом обмене. Экран показывает состояние: когда последний раз
 * всё совпало, или что пора войти заново.
 *
 * Адрес сервера и ручной обмен спрятаны в «Дополнительно»: пригождаются, когда
 * поднят свой сервер, и проверкам, которые гоняют приложение против
 * тестового.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  CloudUpload,
  LogOut,
  RefreshCw,
  KeyRound,
} from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useActiveCharacter } from "@/components/character-provider";
import { SyncConflicts } from "@/components/sync-conflicts";
import { accountRequest } from "@/lib/account-client";
import {
  DEFAULT_SERVER_URL,
  loadLink,
  saveLink,
  linkToServer,
  linkExpired,
  type ServerLink,
} from "@/lib/server-link";
import { syncOnce, describeOutcomes } from "@/lib/sync-client";
import { SYNC_KEYS, SYNC_LABELS } from "@/lib/sync-core";
import {
  STATUS_EVENT,
  describeStatus,
  loadStatus,
  type SyncStatus,
} from "@/lib/sync-status";

export default function ServerSettingsPage() {
  const router = useRouter();
  const { clearActiveCharacter } = useActiveCharacter();
  const [link, setLink] = useState<ServerLink | null>(null);
  const [url, setUrl] = useState(DEFAULT_SERVER_URL);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function deleteAccount() {
    setDeleting(true);
    try {
      const response = await accountRequest("/api/auth/account", { method: "DELETE" });
      if (!response.ok) {
        const body = await response.json();
        toast.error(body.error || "Не удалось удалить аккаунт");
        return;
      }
      saveLink(null);
      setLink(null);
      if (process.env.NEXT_PUBLIC_OFFLINE === "0") {
        clearActiveCharacter();
        router.push("/login");
        router.refresh();
      }
      toast.success("Аккаунт на сервере удалён");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Не удалось удалить аккаунт");
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    const current = loadLink();
    // Restore browser-only storage after hydration; the server cannot read it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLink(current);
    if (current) {
      setUrl(current.url);
      setEmail(current.email);
    }
    setStatus(loadStatus());
  }, []);

  // Строка «2 минуты назад» должна идти вместе с часами, а статус — меняться,
  // когда фоновый обмен что-то записал.
  useEffect(() => {
    const onStatus = () => {
      setStatus(loadStatus());
      setLink(loadLink());
      setNow(Date.now());
    };
    window.addEventListener(STATUS_EVENT, onStatus);
    const tick = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.removeEventListener(STATUS_EVENT, onStatus);
      clearInterval(tick);
    };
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

  // При открытии экрана тихо подтягиваем изменения, если вход ещё действует.
  useEffect(() => {
    const current = loadLink();
    if (!current || linkExpired(current)) return;
    // Schedule the initial network exchange after hydration; StrictMode cleanup
    // cancels the discarded mount before it can start another exchange.
    const initial = setTimeout(() => { void sync(true); }, 0);
    return () => clearTimeout(initial);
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
    setLastResult(null);
    toast.success("Вход выполнен, обмен пойдёт сам");
    void sync(true);
  }

  function disconnect() {
    saveLink(null);
    setLink(null);
    setLastResult(null);
    toast.success("Вы вышли, данные остались на устройстве");
  }

  // Вход сохранён, но сервер его больше не признаёт: форма входа с уже
  // подставленной почтой, данные на устройстве целы.
  const expired =
    link !== null && (linkExpired(link) || status?.state === "auth");
  const signedIn = link !== null && !expired;

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-4">
      <SyncConflicts link={link} />
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Аккаунт и синхронизация</CardTitle>
          <CardDescription>
            {signedIn
              ? `Вы вошли как ${link.email}. Персонажи и записи общие с сайтом и телефоном, обмен идёт сам.`
              : expired
                ? "Сессия истекла, поэтому данные перестали уезжать на сервер. Они целы на этом устройстве: войдите заново, и обмен продолжится."
                : "Приложение работает само по себе. Войдите один раз, и персонажи станут общими: те же на сайте, на телефоне и здесь."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {signedIn ? (
            <>
              <p
                className="rounded-lg border p-3 t-body"
                data-testid="sync-result"
              >
                {lastResult ?? describeStatus(status, now)}
              </p>
              <Button variant="outline" onClick={disconnect} disabled={busy}>
                <LogOut className="mr-1.5 h-4 w-4" />
                Выйти
              </Button>
            </>
          ) : (
            <>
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
                {busy ? "Проверяем…" : expired ? "Войти заново" : "Войти"}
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

          <details
            className="rounded-lg border p-3 t-body"
            data-testid="advanced"
          >
            <summary className="tap-target press flex cursor-pointer items-center text-muted-foreground">
              Дополнительно
            </summary>
            <div className="mt-3 space-y-3">
              {link ? (
                <div>
                  <div className="text-muted-foreground">Адрес сервера</div>
                  <div
                    className="break-all font-medium"
                    data-testid="server-url"
                  >
                    {link.url}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="server-url">Адрес сервера</Label>
                  <Input
                    id="server-url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                  <p className="text-muted-foreground">
                    Менять нужно только если поднят свой сервер.
                  </p>
                </div>
              )}
              {link && (
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={busy}
                  onClick={() => void sync()}
                  data-testid="sync-now"
                >
                  <RefreshCw className="mr-1.5 h-4 w-4" />
                  {busy ? "Обмен…" : "Синхронизировать сейчас"}
                </Button>
              )}
              {link && !signedIn && lastResult && (
                <p className="text-muted-foreground" data-testid="sync-result">
                  {lastResult}
                </p>
              )}
            </div>
          </details>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="t-body text-muted-foreground">
          <details>
            <summary className="tap-target press flex cursor-pointer items-center">
              Что синхронизируется
            </summary>
            <div className="mt-3 space-y-1">
              {SYNC_KEYS.map((key) => (
                <div key={key}>· {SYNC_LABELS[key]}</div>
              ))}
              <p className="pt-2">
                Персонажи, инвентарь, заметки, история и экипировка ездят вместе
                с остальным: заведённое здесь видно на сайте и на телефоне под
                тем же аккаунтом, а стёртое исчезает у всех. Карты пока остаются
                на устройстве: в них картинки, и для них нужно отдельное
                хранилище.
              </p>
              <p>
                Эти пять сливаются по записям, а не целиком: правили одного
                персонажа на телефоне, другого на компьютере — сохранятся оба.
              </p>
              <p>
                Сеть при этом не обязательна: играть можно как раньше, всё лежит
                на устройстве. Обмен случается, когда связь есть.
              </p>
              <p>
                Если состояние менялось и здесь, и на другом устройстве,
                побеждает то, что изменено позже, а проигравшее сохраняется
                рядом и не пропадает.
              </p>
            </div>
          </details>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Безопасность аккаунта</CardTitle>
          <CardDescription>
            {link
              ? `Аккаунт ${link.email} на сервере ${link.url}`
              : process.env.NEXT_PUBLIC_OFFLINE === "0"
                ? "Пароль и удаление вашего аккаунта на этом сервере."
                : "Войдите в аккаунт выше, чтобы изменить пароль или удалить аккаунт на сервере."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row">
          <Button
            render={<Link href="/settings/change-password" />}
            nativeButton={false}
            variant="outline"
            disabled={process.env.NEXT_PUBLIC_OFFLINE !== "0" && !signedIn}
          >
            <KeyRound className="mr-2 h-4 w-4" />
            Сменить пароль
          </Button>
          <Button variant="destructive" disabled={busy || (process.env.NEXT_PUBLIC_OFFLINE !== "0" && !signedIn)} onClick={() => setDeleteOpen(true)}>
            <AlertTriangle className="mr-2 h-4 w-4" />
            Удалить аккаунт
          </Button>
        </CardContent>
      </Card>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Удалить аккаунт?</DialogTitle>
            <DialogDescription>
              Аккаунт{link?.email ? ` ${link.email}` : ""}, его персонажи,
              инвентарь, заметки, история и данные синхронизации на сервере
              будут удалены безвозвратно.
              {process.env.NEXT_PUBLIC_OFFLINE !== "0" &&
                " Копии на этом устройстве сохранятся; синхронизация будет отключена."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              onClick={() => void deleteAccount()}
              disabled={deleting}
            >
              {deleting ? "Удаление…" : "Удалить аккаунт"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
