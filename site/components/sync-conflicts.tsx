"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CONFLICT_HISTORY_EVENT, conflictScope, currentConflictScope, readConflictHistory, type ConflictRecord } from "@/lib/conflict-history";
import { LINK_KEY, type ServerLink } from "@/lib/server-link";
import { recoverConflict, syncOnce } from "@/lib/sync-client";
import { SYNC_LABELS } from "@/lib/sync-core";
import type { ConflictChoice } from "@/lib/sync-merge";

type Selection = { record: ConflictRecord; choice: ConflictChoice; mode: "resolve" | "restore" };
const wholeDocument = (record: ConflictRecord) => record.fields.some((field) => field.path === "/");

export function SyncConflicts({ link }: { link: ServerLink | null }) {
  const scope = conflictScope(link);
  const [records, setRecords] = useState<ConflictRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [busy, setBusy] = useState(false);
  const reload = useCallback(() => {
    try { setRecords(readConflictHistory()); setError(null); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Не удалось прочитать историю"); }
  }, []);
  useEffect(() => {
    // History belongs to browser storage; hydrate only after the account is known.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
    setSelection(null);
    const changed = () => reload();
    const storage = (event: StorageEvent) => {
      if (event.key === LINK_KEY && currentConflictScope() !== scope) setSelection(null);
      reload();
    };
    window.addEventListener(CONFLICT_HISTORY_EVENT, changed);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener(CONFLICT_HISTORY_EVENT, changed);
      window.removeEventListener("storage", storage);
    };
  }, [scope, reload]);

  async function apply() {
    if (!selection) return;
    setBusy(true);
    try {
      const result = await recoverConflict(selection.record.id, selection.choice, selection.mode);
      toast.success(result.message);
      setSelection(null);
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : "Не удалось восстановить версию";
      setError(message);
      toast.error(message);
    } finally { setBusy(false); }
  }
  if (!link) return null;
  // Account props can update one render before the storage hydration effect.
  const scopedRecords = records.filter((record) => record.scope === scope);
  const pending = scopedRecords.filter((record) => record.status === "pending");
  return (
    <Card data-testid="sync-conflicts">
      <CardHeader>
        <CardTitle>История конфликтов</CardTitle>
        <CardDescription>
          {pending.length ? `Ожидают выбора: ${pending.length}. Эти документы не заменяются автоматически.` : "Несовместимых правок, ожидающих выбора, нет."}
          {" "}Показаны записи этого аккаунта на этом устройстве. Общий предел истории: 20 записей и 2 МБ. Старые завершённые записи удаляются первыми.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p role="alert" className="rounded border border-destructive/40 p-3 t-body">{error}</p>}
        <Button variant="outline" disabled={busy} onClick={async () => {
          setBusy(true);
          try { await syncOnce(); reload(); }
          catch (failure) { setError(failure instanceof Error ? failure.message : "Не удалось проверить изменения"); }
          finally { setBusy(false); }
        }}>Проверить новые изменения</Button>
        {scopedRecords.length === 0 && <p className="t-body text-muted-foreground">Здесь появятся сохранённые версии при расхождении данных.</p>}
        {scopedRecords.map((record) => (
          <details key={record.id} className="rounded-lg border p-3" open={record.status === "pending"}>
            <summary className="cursor-pointer t-body font-medium">
              {SYNC_LABELS[record.key] ?? record.key} · {record.status === "pending" ? "Нужен выбор" : record.kind === "checkpoint" ? "Перед восстановлением" : "Сохранённые версии"}
              <span className="block t-caption text-muted-foreground">{new Date(record.createdAt).toLocaleString("ru-RU")}</span>
            </summary>
            <div className="mt-3 space-y-3">
              {record.fields.map((field, index) => (
                <div key={`${field.path}-${index}`} className="space-y-1 rounded bg-muted/40 p-2 t-caption">
                  <p className="font-medium">{field.label}{field.kind === "delete-edit" ? " — удаление и правка" : field.kind === "no-base" ? " — общей версии нет" : ""}</p>
                  <p className="break-all">На устройстве: {field.local}</p>
                  <p className="break-all">На сервере: {field.remote}</p>
                </div>
              ))}
              {record.status === "pending" && <p className="t-caption">{wholeDocument(record)
                ? "Этот документ нельзя безопасно объединить автоматически. Выбор применяется к документу целиком; обе версии остаются в истории."
                : "Независимые изменения сохранятся с обеих сторон. Выбор ниже применяется к спорным полям."}</p>}
              {record.local === null && <p className="t-caption">Перед восстановлением местный документ отсутствовал; сохранена серверная версия.</p>}
              <div className="flex flex-wrap gap-2">
                {(["local", "remote"] as const).map((choice) => (
                  <Button key={choice} variant="outline" disabled={busy || (choice === "local" && record.local === null)}
                    onClick={() => setSelection({ record, choice, mode: record.status === "pending" ? "resolve" : "restore" })}>
                    {record.status === "pending" ? "Выбрать" : "Восстановить"} {choice === "local" ? "локальную" : "серверную"} версию
                  </Button>
                ))}
              </div>
            </div>
          </details>
        ))}
        <Dialog open={selection !== null} onOpenChange={(open) => { if (!open && !busy) setSelection(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selection?.mode === "resolve" ? "Применить решение конфликта?" : "Восстановить сохранённую версию?"}</DialogTitle>
              <DialogDescription>
                {selection && `${SYNC_LABELS[selection.record.key] ?? selection.record.key}: выбрана ${selection.choice === "local" ? "локальная" : "серверная"} версия. `}
                {selection?.mode === "resolve" && !wholeDocument(selection.record)
                  ? "Спорные поля будут взяты из выбранной версии. Независимые изменения объединятся."
                  : "Текущий документ целиком заменится сохранённой версией. Более новые изменения этого документа могут исчезнуть из рабочей копии."}
                {" "}Перед заменой текущая версия будет сохранена в истории. Выбор также отправится на сервер и затем на другие устройства. Если данные уже изменились, операция остановится.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setSelection(null)}>Отмена</Button>
              <Button disabled={busy} onClick={() => void apply()}>{busy ? "Сохраняем версии…" : "Сохранить текущую и применить"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
