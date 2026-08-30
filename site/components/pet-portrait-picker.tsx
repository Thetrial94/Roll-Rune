"use client";

/**
 * Лицо питомца: спутника или фамильяра.
 *
 * Устроено как у персонажа, только проще: по умолчанию подбирается по виду
 * (волк — волк, ворон — ворон), выбранное лежит в самом питомце и едет вместе
 * с персонажем. Отдельного экрана не нужно — кружок с кнопкой стоит прямо в
 * карточке питомца.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Image as ImageIcon, PawPrint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { petPortraitUrl, type PetPortraitSource } from "@/lib/character-portrait";
import { tokenArtGallery, tokenArtUrl } from "@/lib/token-art";
import { AVATAR_ACCEPT, PORTRAIT_SIZE, fileToAvatar } from "@/lib/token-avatar";

export function PetPortraitPicker({
  pet,
  name,
  onChange,
}: {
  pet: PetPortraitSource;
  name: string;
  onChange: (portrait: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const url = petPortraitUrl(pet);
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  const gallery = useMemo(() => tokenArtGallery(), []);
  const found = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return gallery;
    return gallery.filter((item) => item.label.toLowerCase().includes(needle));
  }, [gallery, query]);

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
    <div data-testid="pet-portrait">
      <div className="flex items-center gap-2">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full border border-border object-cover"
          />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
            {initial}
          </span>
        )}
        <Button
          size="sm"
          variant="outline"
          aria-label={`Портрет питомца: ${name || "без имени"}`}
          onClick={() => setOpen((v) => !v)}
          className="h-7 text-[11px]"
        >
          <PawPrint className="mr-1 h-3.5 w-3.5" />
          Лицо
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={AVATAR_ACCEPT}
          aria-label={`Файл портрета питомца: ${name || "без имени"}`}
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          aria-label={`Загрузить портрет питомца: ${name || "без имени"}`}
          onClick={() => inputRef.current?.click()}
          className="h-7 text-[11px]"
        >
          <ImageIcon className="mr-1 h-3.5 w-3.5" />
          {busy ? "…" : "Свой"}
        </Button>
        {pet.portrait && (
          <Button
            size="sm"
            variant="outline"
            aria-label={`Убрать портрет питомца: ${name || "без имени"}`}
            onClick={() => onChange(null)}
            className="h-7 px-2 text-[11px]"
          >
            Сброс
          </Button>
        )}
      </div>

      {open && (
        <div className="mt-2 rounded-lg border p-2">
          <Input
            aria-label="Поиск портрета питомца"
            placeholder="Например, волк"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mb-2 h-7 text-[11px]"
          />
          <div className="grid max-h-48 grid-cols-5 gap-1.5 overflow-auto">
            {found.map((item) => (
              <button
                key={item.key}
                type="button"
                title={item.label}
                aria-label={`Портрет питомца: ${item.label}`}
                onClick={() => {
                  onChange(item.key);
                  setOpen(false);
                }}
                className={`overflow-hidden rounded-full border-2 ${
                  pet.portrait === item.key ? "border-primary" : "border-transparent"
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
        </div>
      )}
    </div>
  );
}
