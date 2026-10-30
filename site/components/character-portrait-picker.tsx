"use client";

/**
 * Выбор лица персонажа.
 *
 * Три пути: оставить подбор по расе и классу, взять готовое лицо из набора или
 * загрузить своё. Ключ из набора весит десяток байт и уезжает на другие
 * устройства вместе с персонажем; своя картинка ужимается до пары десятков
 * килобайт и ездит так же.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Image as ImageIcon, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CharacterPortrait } from "@/components/character-portrait";
import {
  autoPortraitKey,
  hasOwnPortrait,
  type PortraitSource,
} from "@/lib/character-portrait";
import { tokenArtGallery, tokenArtLabel, tokenArtUrl } from "@/lib/token-art";
import { AVATAR_ACCEPT, PORTRAIT_SIZE, fileToAvatar } from "@/lib/token-avatar";

export function CharacterPortraitPicker({
  character,
  onChange,
}: {
  character: PortraitSource & { name?: string };
  onChange: (portrait: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const gallery = useMemo(() => tokenArtGallery(), []);
  const found = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return gallery;
    return gallery.filter((item) => item.label.toLowerCase().includes(needle));
  }, [gallery, query]);

  const auto = autoPortraitKey(character);
  const chosen = hasOwnPortrait(character);

  const pick = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setBusy(true);
      try {
        onChange(await fileToAvatar(file, PORTRAIT_SIZE));
        setOpen(false);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Не удалось загрузить");
      } finally {
        setBusy(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [onChange],
  );

  return (
    <div data-testid="portrait-picker">
      <div className="flex items-center gap-3">
        <CharacterPortrait character={character} size={64} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            aria-label="Выбрать портрет персонажа"
            onClick={() => setOpen((v) => !v)}
            className="h-8 t-caption"
          >
            <Users className="mr-1.5 h-4 w-4" />
            Выбрать лицо
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept={AVATAR_ACCEPT}
            aria-label="Файл портрета персонажа"
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            aria-label="Загрузить свой портрет"
            onClick={() => inputRef.current?.click()}
            className="h-8 t-caption"
          >
            <ImageIcon className="mr-1.5 h-4 w-4" />
            {busy ? "Обрабатываю…" : "Свой файл"}
          </Button>
          {chosen && (
            <Button
              size="sm"
              variant="outline"
              aria-label="Вернуть подбор по расе и классу"
              onClick={() => onChange(null)}
              className="h-8 t-caption"
            >
              <Sparkles className="mr-1.5 h-4 w-4" />
              Как народ и класс
            </Button>
          )}
        </div>
      </div>

      <p className="mt-1.5 t-caption text-muted-foreground">
        {chosen
          ? "Лицо выбрано вручную. Оно едет с персонажем на другие устройства."
          : auto
            ? `Подобрано по расе и классу: ${tokenArtLabel(auto)}.`
            : "Для этого народа и класса портрета в наборе пока нет — показывается буква имени."}
      </p>

      {open && (
        <div className="mt-2 rounded-xl border p-2">
          <Input
            aria-label="Поиск портрета персонажа"
            placeholder="Например, эльф"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mb-2 h-8 t-caption"
          />
          <div className="grid max-h-72 grid-cols-4 gap-2 overflow-auto sm:grid-cols-6">
            {found.map((item) => (
              <button
                key={item.key}
                type="button"
                title={item.label}
                aria-label={`Портрет: ${item.label}`}
                onClick={() => {
                  onChange(item.key);
                  setOpen(false);
                }}
                className={`overflow-hidden rounded-full border-2 ${
                  character.portrait === item.key
                    ? "border-primary"
                    : "border-transparent"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tokenArtUrl(item.key)}
                  alt={item.label}
                  className="aspect-square w-full rounded-full object-cover"
                />
              </button>
            ))}
          </div>
          {found.length === 0 && (
            <p className="t-caption text-muted-foreground">
              Ничего не нашлось. Портреты добавляются в набор скриптом
              scripts/prepare-tokens.py.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
