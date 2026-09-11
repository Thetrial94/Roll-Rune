"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Archive,
  ArchiveRestore,
  Star,
  Users,
  UserPlus,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useGm } from "@/components/gm-provider";
import { GmScreen, GmLoading } from "@/components/gm-screen";
import { ScreenHeader } from "@/components/screen";
import {
  PROGRESSION_LABEL,
  XP_PER_LEVEL,
  addMember,
  awardXp,
  createCampaign,
  deleteCampaign,
  newId,
  partySize,
  removeMember,
  setActiveCampaign,
  shiftPartyLevel,
  sortedCampaigns,
  suggestedPartyLevel,
  updateCampaign,
  updateMember,
  xpToNextLevel,
  type Campaign,
  type Progression,
} from "@/lib/gm-store";

export function GmCampaigns() {
  const { state, update, ready } = useGm();
  // Выбор мастера, если он что-то нажимал; иначе показываем активную кампанию.
  const [picked, setPicked] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  const list = useMemo(() => sortedCampaigns(state), [state]);

  const selectedId =
    picked && state.campaigns.some((c) => c.id === picked)
      ? picked
      : (state.activeCampaignId ?? list[0]?.id ?? null);

  const selected = list.find((c) => c.id === selectedId) ?? null;

  const handleCreate = () => {
    const name = newName.trim();
    if (!name) {
      toast.error("Введите название кампании");
      return;
    }
    const id = newId();
    update((prev) => createCampaign(prev, name, { id }));
    setPicked(id);
    setNewName("");
    toast.success(`Кампания «${name}» создана`);
  };

  const handleDelete = (campaign: Campaign) => {
    toast(`Удалить «${campaign.name}»?`, {
      description: "Состав группы и настройки кампании будут потеряны.",
      action: {
        label: "Удалить",
        onClick: () => {
          update((prev) => deleteCampaign(prev, campaign.id));
          setPicked(null);
          toast.success("Кампания удалена");
        },
      },
      cancel: { label: "Отмена", onClick: () => {} },
    });
  };

  if (!ready) {
    return <GmLoading>Загружаю кампании…</GmLoading>;
  }

  return (
    <GmScreen width="wide">
      <div>
        <ScreenHeader
          icon={Users}
          title="Группы и кампании"
          subtitle="Несколько столов параллельно: у каждого свой состав игроков и свой уровень партии. Активная кампания подставляется в генератор столкновений."
        />

        {/* Явная одна колонка на телефоне: у неявной ширина считается по
            содержимому, и поле ввода вместе со списком кампаний растягивало
            страницу вдвое шире экрана. */}
        <div className="grid grid-cols-1 gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(240px,320px)_1fr]">
          <aside className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreate();
                }}
                placeholder="Название кампании"
                aria-label="Название новой кампании"
              />
              <Button onClick={handleCreate} size="icon" aria-label="Создать">
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {list.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center">
                <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
                <p className="t-body text-muted-foreground">
                  Пока ни одной кампании. Введите название и нажмите плюс.
                </p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {list.map((campaign) => {
                  const isSelected = campaign.id === selectedId;
                  const isActive = campaign.id === state.activeCampaignId;
                  return (
                    <li key={campaign.id}>
                      {/* Выбранная строка подсвечивается так же, как активный
                          раздел в боковой полосе: тонкая заливка основного
                          цвета и рамка. Раньше это была заливка акцентом в
                          40% — на телефоне карточка во всю ширину оказывалась
                          самым громким пятном экрана, громче собственного
                          содержимого. */}
                      <button
                        type="button"
                        onClick={() => setPicked(campaign.id)}
                        className={`press w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/12"
                            : "border-border hover:bg-primary/5"
                        } ${campaign.archived ? "opacity-60" : ""}`}
                      >
                        <div className="flex items-center gap-1.5">
                          {isActive && (
                            <Star
                              className="h-3.5 w-3.5 shrink-0 fill-primary text-primary"
                              aria-label="активная"
                            />
                          )}
                          <span className="truncate font-medium">
                            {campaign.name}
                          </span>
                        </div>
                        <div className="mt-0.5 t-caption text-muted-foreground">
                          {partySize(campaign)} игрок(ов) · уровень{" "}
                          {campaign.partyLevel}
                          {campaign.archived ? " · архив" : ""}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          {selected ? (
            <CampaignDetails
              campaign={selected}
              isActive={selected.id === state.activeCampaignId}
              onActivate={() =>
                update((prev) => setActiveCampaign(prev, selected.id))
              }
              onPatch={(patch) =>
                update((prev) => updateCampaign(prev, selected.id, patch))
              }
              onDelete={() => handleDelete(selected)}
              onAddMember={() => update((prev) => addMember(prev, selected.id))}
              onMemberPatch={(memberId, patch) =>
                update((prev) =>
                  updateMember(prev, selected.id, memberId, patch)
                )
              }
              onMemberRemove={(memberId) =>
                update((prev) => removeMember(prev, selected.id, memberId))
              }
              onAwardXp={(amount) => {
                update((prev) => awardXp(prev, selected.id, amount));
                toast.success(`Начислено ${amount} опыта`);
              }}
              onShiftLevel={(delta) =>
                update((prev) => shiftPartyLevel(prev, selected.id, delta))
              }
            />
          ) : (
            <div className="flex items-center justify-center rounded-xl border border-dashed p-12 t-body text-muted-foreground">
              Выберите кампанию слева или создайте новую.
            </div>
          )}
        </div>
      </div>
    </GmScreen>
  );
}

interface DetailsProps {
  campaign: Campaign;
  isActive: boolean;
  onActivate: () => void;
  onPatch: (patch: Partial<Campaign>) => void;
  onDelete: () => void;
  onAddMember: () => void;
  onMemberPatch: (
    memberId: string,
    patch: Partial<Campaign["members"][number]>
  ) => void;
  onMemberRemove: (memberId: string) => void;
  onAwardXp: (amount: number) => void;
  onShiftLevel: (delta: number) => void;
}

function CampaignDetails({
  campaign,
  isActive,
  onActivate,
  onPatch,
  onDelete,
  onAddMember,
  onMemberPatch,
  onMemberRemove,
  onAwardXp,
  onShiftLevel,
}: DetailsProps) {
  const suggested = suggestedPartyLevel(campaign);

  return (
    <section className="space-y-6">
      <div className="rounded-xl border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {isActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/15 px-2.5 py-1 t-caption font-semibold text-primary">
              <Star className="h-3.5 w-3.5 fill-current" />
              Активная кампания
            </span>
          ) : (
            <Button variant="outline" size="sm" onClick={onActivate}>
              <Star className="mr-1.5 h-3.5 w-3.5" />
              Сделать активной
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPatch({ archived: !campaign.archived })}
          >
            {campaign.archived ? (
              <>
                <ArchiveRestore className="mr-1.5 h-3.5 w-3.5" />
                Вернуть из архива
              </>
            ) : (
              <>
                <Archive className="mr-1.5 h-3.5 w-3.5" />В архив
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="ml-auto text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Удалить
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-name">Название</Label>
            <Input
              id="campaign-name"
              value={campaign.name}
              onChange={(e) => onPatch({ name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="party-level">Уровень партии</Label>
            <Input
              id="party-level"
              type="number"
              min={1}
              max={20}
              value={campaign.partyLevel}
              onChange={(e) => onPatch({ partyLevel: Number(e.target.value) })}
            />
            {suggested !== null && suggested !== campaign.partyLevel && (
              <button
                type="button"
                onClick={() => onPatch({ partyLevel: suggested })}
                className="t-caption text-primary hover:underline"
              >
                По составу: {suggested} — применить
              </button>
            )}
          </div>
        </div>

        <ProgressionBlock
          campaign={campaign}
          onAward={onAwardXp}
          onShiftLevel={onShiftLevel}
          onSwitch={(progression) => onPatch({ progression })}
        />

        <div className="space-y-1.5">
          <Label htmlFor="campaign-summary">О кампании</Label>
          <Textarea
            id="campaign-summary"
            rows={3}
            value={campaign.summary}
            placeholder="Завязка, тон игры, где остановились в прошлый раз…"
            onChange={(e) => onPatch({ summary: e.target.value })}
          />
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold">
            Состав группы
            <span className="ml-2 t-body font-normal text-muted-foreground">
              {partySize(campaign)} игрок(ов)
            </span>
          </h2>
          <Button size="sm" variant="outline" onClick={onAddMember}>
            <UserPlus className="mr-1.5 h-3.5 w-3.5" />
            Добавить игрока
          </Button>
        </div>

        {campaign.members.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center t-body text-muted-foreground">
            Пока никого. Добавьте игроков — от их числа и уровня считается
            бюджет столкновений.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-separate border-spacing-y-1.5 t-body">
              <thead>
                <tr className="text-left t-caption uppercase tracking-wide text-muted-foreground">
                  <th className="px-2 font-medium">Игрок</th>
                  <th className="px-2 font-medium">Персонаж</th>
                  <th className="px-2 font-medium">Происхождение</th>
                  <th className="px-2 font-medium">Класс</th>
                  <th className="w-20 px-2 font-medium">Ур.</th>
                  <th className="w-10 px-2" />
                </tr>
              </thead>
              <tbody>
                {campaign.members.map((member) => (
                  <tr key={member.id} className="rounded-lg bg-muted/30">
                    <td className="px-1 py-1">
                      <Input
                        className="h-9"
                        value={member.playerName}
                        placeholder="Имя"
                        aria-label="Имя игрока"
                        onChange={(e) =>
                          onMemberPatch(member.id, {
                            playerName: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="px-1 py-1">
                      <Input
                        className="h-9"
                        value={member.characterName}
                        placeholder="Персонаж"
                        aria-label="Имя персонажа"
                        onChange={(e) =>
                          onMemberPatch(member.id, {
                            characterName: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="px-1 py-1">
                      <Input
                        className="h-9"
                        value={member.ancestry}
                        placeholder="Человек"
                        aria-label="Происхождение"
                        onChange={(e) =>
                          onMemberPatch(member.id, { ancestry: e.target.value })
                        }
                      />
                    </td>
                    <td className="px-1 py-1">
                      <Input
                        className="h-9"
                        value={member.characterClass}
                        placeholder="Воин"
                        aria-label="Класс"
                        onChange={(e) =>
                          onMemberPatch(member.id, {
                            characterClass: e.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="px-1 py-1">
                      <Input
                        className="h-9"
                        type="number"
                        min={1}
                        max={20}
                        value={member.level}
                        aria-label="Уровень"
                        onChange={(e) =>
                          onMemberPatch(member.id, {
                            level: Number(e.target.value),
                          })
                        }
                      />
                    </td>
                    <td className="px-1 py-1 text-center">
                      <button
                        type="button"
                        onClick={() => onMemberRemove(member.id)}
                        aria-label="Убрать игрока"
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function ProgressionBlock({
  campaign,
  onAward,
  onShiftLevel,
  onSwitch,
}: {
  campaign: Campaign;
  onAward: (amount: number) => void;
  onShiftLevel: (delta: number) => void;
  onSwitch: (progression: Progression) => void;
}) {
  const milestone = campaign.progression === "milestone";

  const changeLevel = (delta: number) => {
    const target = campaign.partyLevel + delta;
    if (target < 1 || target > 20) return;
    toast(
      delta > 0
        ? `Поднять партию до ${target} уровня?`
        : `Понизить партию до ${target} уровня?`,
      {
        description: "Уровень изменится и у всех участников группы.",
        action: {
          label: delta > 0 ? "Поднять" : "Понизить",
          onClick: () => {
            onShiftLevel(delta);
            toast.success(`Уровень партии: ${target}`);
          },
        },
        cancel: { label: "Отмена", onClick: () => {} },
      }
    );
  };

  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="t-body font-medium">Рост партии</span>
        <div className="flex items-center gap-0.5 rounded-lg border bg-background p-0.5">
          {(["xp", "milestone"] as Progression[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => onSwitch(value)}
              aria-pressed={campaign.progression === value}
              className={`press rounded-md px-2.5 py-1 t-caption font-medium transition-colors ${
                campaign.progression === value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent"
              }`}
            >
              {PROGRESSION_LABEL[value]}
            </button>
          ))}
        </div>
      </div>

      {milestone ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="t-body text-muted-foreground">
              Уровень {campaign.partyLevel} · опыт не считается, уровень даёте
              вы
            </span>
            <div className="ml-auto flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={campaign.partyLevel <= 1}
                onClick={() => changeLevel(-1)}
              >
                <ChevronDown className="mr-1 h-3.5 w-3.5" />
                Понизить
              </Button>
              <Button
                size="sm"
                disabled={campaign.partyLevel >= 20}
                onClick={() => changeLevel(1)}
              >
                <ChevronUp className="mr-1 h-3.5 w-3.5" />
                Поднять уровень
              </Button>
            </div>
          </div>
          <p className="t-caption text-muted-foreground">
            Подходит, если вы даёте уровни за сюжетные вехи, а не за убитых
            противников. Бои при этом считаются как обычно — просто без награды.
          </p>
        </div>
      ) : (
        <XpProgress campaign={campaign} onAward={onAward} />
      )}
    </div>
  );
}

function XpProgress({
  campaign,
  onAward,
}: {
  campaign: Campaign;
  onAward: (amount: number) => void;
}) {
  const [amount, setAmount] = useState("");
  const toNext = xpToNextLevel(campaign);
  const maxed = campaign.partyLevel >= 20;
  const percent = maxed ? 100 : Math.round((campaign.xp / XP_PER_LEVEL) * 100);

  const give = () => {
    const parsed = parseInt(amount, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error("Введите количество опыта");
      return;
    }
    onAward(parsed);
    setAmount("");
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="t-body text-muted-foreground">
          {maxed
            ? "двадцатый уровень — дальше расти некуда"
            : `${campaign.xp} из ${XP_PER_LEVEL} · до уровня ${campaign.partyLevel + 1} осталось ${toNext}`}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Input
            className="h-9 w-24"
            type="number"
            min={1}
            value={amount}
            placeholder="+ опыт"
            aria-label="Сколько опыта начислить"
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") give();
            }}
          />
          <Button size="sm" variant="outline" onClick={give}>
            Начислить
          </Button>
        </div>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className="t-caption text-muted-foreground">
        За бои опыт начисляется сам при завершении боя. Здесь — за всё
        остальное: разгаданные загадки, переговоры, пройденные испытания.
      </p>
    </div>
  );
}
