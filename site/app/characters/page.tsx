"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { formatAncestry } from "@/lib/ancestries";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Screen, ScreenHeader } from "@/components/screen";
import {
  User,
  Users,
  Plus,
  Swords,
  Wand2,
  Shield,
  Trash2,
  AlertTriangle,
  KeyRound,
  Archive,
  ArchiveRestore,
  Trash,
} from "lucide-react";
import { toast } from "sonner";
import { useActiveCharacter } from "@/components/character-provider";
import type { Pf2eCharacter } from "@/lib/models";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button-variants";
import { RaceClassPicker } from "@/components/race-class-picker";
import { CharacterPortrait } from "@/components/character-portrait";

const classIcons: Record<string, typeof Swords> = {
  Воин: Swords,
  Следопыт: Swords,
  Плут: Swords,
  Волшебник: Wand2,
  Чародей: Wand2,
  Бард: Wand2,
  Жрец: Shield,
  Чемпион: Shield,
  Друид: Shield,
  Монах: Swords,
  Варвар: Swords,
  Изобретатель: Wand2,
};

function CharacterCard({
  character,
  isActive,
  onSelect,
  onArchive,
  onDelete,
}: {
  character: Pf2eCharacter;
  isActive: boolean;
  onSelect: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const Icon = classIcons[character.characterClass] ?? User;
  void Icon;

  return (
    <Card className={cn("card-hover", isActive && "ring-2 ring-primary")}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2.5">
          {/* Лицо вместо значка класса: в списке из пяти персонажей их
              различают по лицам, а не по одинаковым иконкам. */}
          <CharacterPortrait character={character} size={36} />
          {character.name}
          {isActive && (
            <span className="t-caption font-normal text-primary ml-auto">
              Активен
            </span>
          )}
        </CardTitle>
        <CardDescription>
          {formatAncestry(character)}, {character.characterClass.toLowerCase()}{" "}
          {character.level} уровня
          {character.background ? ` — ${character.background}` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex gap-2">
        <Button onClick={onSelect} className="flex-1">
          Играть этим персонажем
        </Button>
        <Button variant="outline" onClick={onArchive}>
          <Archive className="h-4 w-4 mr-1" />
          Архивировать
        </Button>
        <Button variant="destructive" size="icon" onClick={onDelete}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}

export default function CharactersPage() {
  const router = useRouter();
  const {
    activeCharacter,
    setActiveCharacter,
    clearActiveCharacter,
    isLoading: ctxLoading,
  } = useActiveCharacter();
  const [characters, setCharacters] = useState<Pf2eCharacter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [race, setRace] = useState("");
  const [heritage, setHeritage] = useState("");
  const [gender, setGender] = useState("");
  const [charClass, setCharClass] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [deleteCharId, setDeleteCharId] = useState<string | null>(null);
  const [deleteCharName, setDeleteCharName] = useState("");
  const [isDeletingChar, setIsDeletingChar] = useState(false);

  const [archiveCharId, setArchiveCharId] = useState<string | null>(null);
  const [archiveCharName, setArchiveCharName] = useState("");
  const [isArchivingChar, setIsArchivingChar] = useState(false);

  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archivedCharacters, setArchivedCharacters] = useState<Pf2eCharacter[]>(
    []
  );
  const [isLoadingArchive, setIsLoadingArchive] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [archivedDeleteId, setArchivedDeleteId] = useState<string | null>(null);
  const [archivedDeleteName, setArchivedDeleteName] = useState("");
  const [isDeletingArchived, setIsDeletingArchived] = useState(false);

  const fetchCharacters = useCallback(async () => {
    try {
      const res = await fetch("/api/characters");
      const data = await res.json();
      setCharacters(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Не удалось загрузить персонажей");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCharacters();
  }, [fetchCharacters]);

  const visibleCharacters = useMemo(() => characters, [characters]);

  const handleSelect = useCallback(
    (character: Pf2eCharacter) => {
      setActiveCharacter({
        id: character.id,
        name: character.name,
        heritage: character.heritage,
        // Пол и наследие участвуют в подборе лица: без них кружок в шапке
        // терял портрет до перезагрузки страницы.
        versatileHeritage: character.versatileHeritage,
        gender: character.gender,
        characterClass: character.characterClass,
        level: character.level,
        skills: character.skills ?? undefined,
        classChoices: character.classChoices ?? undefined,
      });
      router.push("/");
    },
    [setActiveCharacter, router]
  );

  const handleCreate = useCallback(async () => {
    if (!name.trim() || !race || !charClass) {
      toast.error("Заполните все поля");
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          race,
          class: charClass,
          ...(heritage ? { heritage } : {}),
          ...(gender ? { gender } : {}),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Ошибка создания персонажа");
        return;
      }

      const character: Pf2eCharacter = await res.json();
      toast.success("Персонаж создан");
      setOpen(false);
      setName("");
      setRace("");
      setCharClass("");
      setHeritage("");
      setGender("");
      await fetchCharacters();

      setActiveCharacter({
        id: character.id,
        name: character.name,
        heritage: character.heritage,
        versatileHeritage: character.versatileHeritage,
        gender: character.gender,
        characterClass: character.characterClass,
        level: character.level,
        classChoices: character.classChoices ?? undefined,
      });
      router.push("/");
    } catch {
      toast.error("Ошибка создания персонажа");
    } finally {
      setIsCreating(false);
    }
  }, [
    name,
    race,
    heritage,
    gender,
    charClass,
    fetchCharacters,
    setActiveCharacter,
    router,
  ]);

  const handleDeleteCharacter = useCallback(async () => {
    if (!deleteCharId) return;
    setIsDeletingChar(true);
    try {
      const res = await fetch(`/api/characters/${deleteCharId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Ошибка удаления персонажа");
        return;
      }

      toast.success("Персонаж удалён");
      setDeleteCharId(null);
      if (activeCharacter?.id === deleteCharId) {
        clearActiveCharacter();
      }
      await fetchCharacters();
    } catch {
      toast.error("Ошибка удаления персонажа");
    } finally {
      setIsDeletingChar(false);
    }
  }, [deleteCharId, activeCharacter, clearActiveCharacter, fetchCharacters]);

  const handleArchiveCharacter = useCallback(async () => {
    if (!archiveCharId) return;
    setIsArchivingChar(true);
    try {
      const res = await fetch("/api/character/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ characterId: archiveCharId }),
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Ошибка архивирования персонажа");
        return;
      }

      toast.success("Персонаж архивирован");
      setArchiveCharId(null);
      if (activeCharacter?.id === archiveCharId) {
        clearActiveCharacter();
      }
      await fetchCharacters();
    } catch {
      toast.error("Ошибка архивирования персонажа");
    } finally {
      setIsArchivingChar(false);
    }
  }, [archiveCharId, activeCharacter, clearActiveCharacter, fetchCharacters]);

  const handleDeleteAccount = useCallback(async () => {
    setIsDeletingAccount(true);
    try {
      const res = await fetch("/api/auth/account", {
        method: "DELETE",
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Ошибка удаления аккаунта");
        return;
      }

      toast.success("Аккаунт удалён");
      clearActiveCharacter();
      router.push("/login");
    } catch {
      toast.error("Ошибка удаления аккаунта");
    } finally {
      setIsDeletingAccount(false);
    }
  }, [clearActiveCharacter, router]);

  const fetchArchivedCharacters = useCallback(async () => {
    setIsLoadingArchive(true);
    try {
      const res = await fetch("/api/character/archived");
      const data = await res.json();
      setArchivedCharacters(Array.isArray(data) ? data : []);
    } catch {
      toast.error("Не удалось загрузить архивированных персонажей");
    } finally {
      setIsLoadingArchive(false);
    }
  }, []);

  const handleRestore = useCallback(
    async (character: Pf2eCharacter) => {
      setRestoringId(character.id);
      try {
        const res = await fetch(`/api/characters/archive/${character.id}`, {
          method: "POST",
        });

        if (!res.ok) {
          const err = await res.json();
          toast.error(err.error || "Ошибка восстановления персонажа");
          return;
        }

        toast.success("Персонаж восстановлен");
        await fetchArchivedCharacters();
        await fetchCharacters();
      } catch {
        toast.error("Ошибка восстановления персонажа");
      } finally {
        setRestoringId(null);
      }
    },
    [fetchArchivedCharacters, fetchCharacters]
  );

  const handleArchivedDelete = useCallback(async () => {
    if (!archivedDeleteId) return;
    setIsDeletingArchived(true);
    try {
      const res = await fetch(`/api/characters/archive/${archivedDeleteId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error || "Ошибка удаления персонажа");
        return;
      }

      toast.success("Персонаж удалён безвозвратно");
      setArchivedDeleteId(null);
      await fetchArchivedCharacters();
    } catch {
      toast.error("Ошибка удаления персонажа");
    } finally {
      setIsDeletingArchived(false);
    }
  }, [archivedDeleteId, fetchArchivedCharacters]);

  return (
    <Screen>
      <div>
        <ScreenHeader
          icon={Users}
          title="Личный кабинет"
          subtitle={
            activeCharacter
              ? `Активен: ${activeCharacter.name}`
              : "Персонажи и настройки учётной записи"
          }
        />
        <div className="mb-6 flex items-center justify-end">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setArchiveOpen(true);
                fetchArchivedCharacters();
              }}
            >
              <Archive className="h-4 w-4 mr-1" />
              Архив
            </Button>
            <Dialog
              open={open}
              onOpenChange={(v) => {
                setOpen(v);
                if (!v) {
                  // Сбрасываем всё: иначе второе открытие окна стартовало с
                  // наследием и полом от прошлого персонажа.
                  setName("");
                  setRace("");
                  setHeritage("");
                  setGender("");
                  setCharClass("");
                }
              }}
            >
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-1" />
                  Создать
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[85dvh] grid-rows-[auto_1fr_auto] p-0 gap-0">
                <DialogHeader className="px-6 pt-6">
                  <DialogTitle>Новый персонаж</DialogTitle>
                  <DialogDescription>
                    Выберите имя, расу и класс для нового персонажа
                  </DialogDescription>
                </DialogHeader>
                <div className="overflow-y-auto px-6 py-4 min-h-0">
                  <div className="grid gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="name">Имя персонажа</Label>
                      <Input
                        id="name"
                        placeholder="Например: Ксандр"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                    <RaceClassPicker
                      selectedRace={race}
                      selectedClass={charClass}
                      selectedHeritage={heritage}
                      onRaceChange={(r) => {
                        setRace(r);
                        // Наследие привязано к народу: сменил народ — старое
                        // наследие может быть ему недоступно.
                        setHeritage("");
                      }}
                      onClassChange={setCharClass}
                      onHeritageChange={setHeritage}
                      selectedGender={gender}
                      onGenderChange={setGender}
                    />
                  </div>
                </div>
                <DialogFooter className="px-6 pb-6">
                  <Button
                    variant="outline"
                    onClick={() => setOpen(false)}
                    disabled={isCreating}
                  >
                    Отмена
                  </Button>
                  <Button onClick={handleCreate} disabled={isCreating}>
                    {isCreating ? "Создание..." : "Создать"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {isLoading || ctxLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-4 w-64 mt-2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : visibleCharacters.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <User className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium mb-1">Нет персонажей</p>
            <p className="t-body text-muted-foreground mb-4">
              Создайте первого персонажа, чтобы начать игру
            </p>
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Создать персонажа
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleCharacters.map((character) => (
              <CharacterCard
                key={character.id}
                character={character}
                isActive={character.id === activeCharacter?.id}
                onSelect={() => handleSelect(character)}
                onDelete={() => {
                  setDeleteCharId(character.id);
                  setDeleteCharName(character.name);
                }}
                onArchive={() => {
                  setArchiveCharId(character.id);
                  setArchiveCharName(character.name);
                }}
              />
            ))}
          </div>
        )}

        <div className="mt-8 pt-6 border-t flex flex-col sm:flex-row gap-2">
          <Link
            href="/settings/change-password"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full sm:w-auto"
            )}
          >
            <KeyRound className="h-4 w-4 mr-2" />
            Сменить пароль
          </Link>
          <Button
            variant="destructive"
            onClick={() => setDeleteAccountOpen(true)}
            className="w-full sm:w-auto"
          >
            <AlertTriangle className="h-4 w-4 mr-2" />
            Удалить аккаунт
          </Button>
        </div>
      </div>

      <Dialog
        open={deleteCharId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteCharId(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Удалить персонажа</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите удалить персонажа{" "}
              <strong>{deleteCharName}</strong>? Это действие нельзя отменить.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteCharId(null)}
              disabled={isDeletingChar}
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteCharacter}
              disabled={isDeletingChar}
            >
              {isDeletingChar ? "Удаление..." : "Удалить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={archiveCharId !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveCharId(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Архивировать персонажа</DialogTitle>
            <DialogDescription>
              Отправить персонажа <strong>{archiveCharName}</strong> в архив? Вы
              сможете восстановить его позже из архива.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setArchiveCharId(null)}
              disabled={isArchivingChar}
            >
              Отмена
            </Button>
            <Button onClick={handleArchiveCharacter} disabled={isArchivingChar}>
              {isArchivingChar ? "Архивирование..." : "Архивировать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteAccountOpen} onOpenChange={setDeleteAccountOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Удалить аккаунт</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите удалить аккаунт? Все ваши данные будут
              безвозвратно удалены: персонажи, инвентарь, заметки, история
              изменений. Это действие нельзя отменить.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteAccountOpen(false)}
              disabled={isDeletingAccount}
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={isDeletingAccount}
            >
              {isDeletingAccount ? "Удаление..." : "Удалить аккаунт"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <DialogContent className="max-h-[85dvh] flex flex-col gap-0 p-0">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>Архив персонажей</DialogTitle>
            <DialogDescription>
              Восстановите или окончательно удалите архивированных персонажей
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto px-6 py-4 min-h-0">
            {isLoadingArchive ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-5 w-36" />
                      <Skeleton className="h-4 w-52 mt-2" />
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : archivedCharacters.length === 0 ? (
              <div className="text-center py-12">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                  <Archive className="h-8 w-8 text-muted-foreground" />
                </div>
                <p className="text-lg font-medium mb-1">Архив пуст</p>
                <p className="t-body text-muted-foreground">
                  Здесь появятся архивированные персонажи
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {archivedCharacters.map((character) => (
                  <Card key={character.id}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <ArchiveRestore className="h-4 w-4 text-muted-foreground" />
                        {character.name}
                      </CardTitle>
                      <CardDescription>
                        {character.characterClass} · {formatAncestry(character)} ·{" "}
                        {character.level} уровня
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleRestore(character)}
                        disabled={restoringId === character.id}
                      >
                        <ArchiveRestore className="h-4 w-4 mr-1" />
                        {restoringId === character.id
                          ? "Восстановление..."
                          : "Восстановить"}
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => {
                          setArchivedDeleteId(character.id);
                          setArchivedDeleteName(character.name);
                        }}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={archivedDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setArchivedDeleteId(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Удалить архивированного персонажа</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите окончательно удалить персонажа{" "}
              <strong>{archivedDeleteName}</strong>? Это действие нельзя
              отменить.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setArchivedDeleteId(null)}
              disabled={isDeletingArchived}
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              onClick={handleArchivedDelete}
              disabled={isDeletingArchived}
            >
              {isDeletingArchived ? "Удаление..." : "Удалить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}
