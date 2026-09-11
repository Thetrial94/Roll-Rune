"use client";

import {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Weight,
  Package,
  Sword,
  Crosshair,
  Shield,
  FlaskConical,
  FlaskRound,
  Skull,
  Shirt,
  ScrollText,
  Wand2,
  Coins,
  Sparkles,
  Banknote,
  Gem,
  Backpack,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { InventoryItem, ItemCategory, EquipSlotType } from "@/lib/models";
import {
  inventoryItemSchema,
  itemCategoryEnum,
  equipSlotEnum,
} from "@/lib/validation";
import type { ItemState } from "@/lib/bulk";
import { formatBulk, MAX_INVESTED_PER_DAY } from "@/lib/bulk";
import { abilityMod } from "@/lib/combat-calc";
import { useActiveCharacter } from "@/components/character-provider";
import {
  canHaveRunes,
  hasRunes,
  runesOf,
  transferRunes,
  transferTargets,
} from "@/lib/item-runes";
import { weaponRuneSlots, armorRuneSlots } from "@/lib/data";
import {
  captureSet,
  planChanges,
  missingCount,
  describeSet,
  saveSet,
  saveGearSets,
  loadGearSets,
  subscribeGearSets,
  getGearSetsSnapshot,
  getGearSetsServerSnapshot,
  GEAR_SET_KEYS,
  GEAR_SET_LABEL,
  GEAR_SET_HINT,
  type GearSet,
  type GearSetKey,
} from "@/lib/gear-sets";
import { bagOfHoldingOverfilled } from "@/lib/bulk";
import {
  inventoryEncumbrance,
  encumbranceHint,
  encumbranceLabels,
  formatItemBulk,
  itemStateLabels,
  itemStateOf,
  bulkTenthsOf,
  isCoinItem,
  toBulkItem,
  toBulkItems,
} from "@/lib/inventory-bulk";

interface ItemForm {
  name: string;
  quantity: number;
  weight: number;
  price: number;
  description: string;
  category: ItemCategory;
  icon: string;
  equipSlot: EquipSlotType;
  bulkTenths: number;
  state: ItemState;
  containerKind: "" | "backpack" | "bagOfHolding";
}

const defaultForm: ItemForm = {
  name: "",
  quantity: 1,
  weight: 0,
  price: 0,
  description: "",
  category: "other",
  icon: "Package",
  equipSlot: null,
  bulkTenths: 0,
  state: "STOWED",
  containerKind: "",
};

const itemStateOrder: ItemState[] = ["WORN", "HELD", "STOWED"];

const containerKindLabels: Record<string, string> = {
  backpack: "Рюкзак",
  bagOfHolding: "Сумка хранения",
};

/** Человеческая подпись руны: «Стихия: Огня». */
function runeLabel(slotKey: string, value: string): string {
  for (const slot of [...weaponRuneSlots, ...armorRuneSlots]) {
    if (slot.key !== slotKey) continue;
    const choice = slot.choices.find((c) => c.value === value);
    if (choice) return `${slot.label}: ${choice.label}`;
  }
  return value;
}

const categoryLabels: Record<ItemCategory, string> = {
  weapon: "Оружие",
  armor: "Броня",
  potion: "Зелья",
  alchemical: "Алхимия",
  talisman: "Талисманы",
  scroll: "Свитки",
  magic_item: "Магические предметы",
  gear: "Снаряжение",
  other: "Прочее",
};

const categoryIcons: Record<ItemCategory, typeof Package> = {
  weapon: Sword,
  armor: Shield,
  potion: FlaskConical,
  alchemical: FlaskRound,
  talisman: Sparkles,
  scroll: ScrollText,
  magic_item: Wand2,
  gear: Backpack,
  other: Package,
};

const categoryOrder: ItemCategory[] = [
  "weapon",
  "armor",
  "potion",
  "alchemical",
  "talisman",
  "scroll",
  "magic_item",
  "gear",
  "other",
];

function renderItemIcon(iconName: string, className: string = "h-5 w-5") {
  const icons: Record<string, React.ReactNode> = {
    Sword: <Sword className={className} />,
    Crosshair: <Crosshair className={className} />,
    Shield: <Shield className={className} />,
    FlaskConical: <FlaskConical className={className} />,
    Coins: <Coins className={className} />,
    Sparkles: <Sparkles className={className} />,
    // Имена значков приходят из магазина (`shopToInventoryIcon`): чего нет в
    // этой карте, рисуется коробкой — так яд и свиток выглядели как мешок.
    Skull: <Skull className={className} />,
    ScrollText: <ScrollText className={className} />,
    FlaskRound: <FlaskRound className={className} />,
    Shirt: <Shirt className={className} />,
    Gem: <Gem className={className} />,
  };
  return icons[iconName] ?? <Package className={className} />;
}

const equipSlotLabels: Record<string, string> = {
  armor: "Броня",
  melee: "Оружие ближнего боя",
  ranged: "Оружие дальнего боя",
  amulet: "Амулет",
  boots: "Сапоги",
  gloves: "Перчатки",
  belt: "Пояс",
  hat: "Шляпа",
  ring: "Кольцо",
};

function isCoin(item: InventoryItem) {
  return (
    item.name.includes("монет") ||
    (item.category === "other" && item.icon === "Coins")
  );
}

export function InventoryList() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ItemForm>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [filterCategory, setFilterCategory] = useState<ItemCategory | null>(
    null,
  );
  const [strength, setStrength] = useState(10);
  const { activeCharacter } = useActiveCharacter();

  useEffect(() => {
    fetch("/api/inventory")
      .then((r) => r.json())
      .then((data) => {
        setItems(Array.isArray(data) ? data : []);
        setLoaded(true);
      })
      .catch(() => {
        setLoaded(true);
      });
  }, []);

  useEffect(() => {
    // Лимиты переноски зависят от Силы активного персонажа.
    const params = activeCharacter
      ? `?characterId=${encodeURIComponent(activeCharacter.id)}`
      : "";
    fetch(`/api/character${params}`)
      // Отказ сервера — это «персонажа нет», а не битые данные в состоянии:
      // иначе экран падает на первом же обращении к полям.
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const value = data?.strength;
        setStrength(
          typeof value === "number" && Number.isFinite(value) ? value : 10,
        );
      })
      .catch(() => {});
  }, [activeCharacter]);

  const openAdd = useCallback(() => {
    setEditingId(null);
    setForm(defaultForm);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((item: InventoryItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      quantity: item.quantity,
      weight: item.weight,
      price: item.price,
      description: item.description,
      category: item.category,
      icon: item.icon,
      equipSlot: item.equipSlot ?? null,
      bulkTenths: bulkTenthsOf(item),
      state: itemStateOf(item),
      containerKind:
        item.isContainer && item.containerKind ? item.containerKind : "",
    });
    setDialogOpen(true);
  }, []);

  const handleSave = useCallback(async () => {
    // Пустая строка в форме означает «не контейнер».
    const parsed = inventoryItemSchema.safeParse({
      ...form,
      isContainer: form.containerKind !== "",
      containerKind: form.containerKind === "" ? null : form.containerKind,
    });
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      toast.error(first?.message || "Некорректные данные");
      return;
    }

    setSaving(true);
    const id = toast.loading("Сохраняем...");

    try {
      if (editingId) {
        const res = await fetch("/api/inventory", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingId, ...parsed.data }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Ошибка сохранения");
        }

        const updated = await res.json();
        setItems((prev) => prev.map((i) => (i.id === editingId ? updated : i)));
        toast.success("Сохранено", { id });
      } else {
        const res = await fetch("/api/inventory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Ошибка создания");
        }

        const created = await res.json();
        setItems((prev) => [...prev, created]);
        toast.success("Предмет добавлен", { id });
      }

      setDialogOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка сохранения", { id });
    } finally {
      setSaving(false);
    }
  }, [form, editingId]);

  const patchItem = useCallback(
    async (item: InventoryItem, patch: Partial<InventoryItem>) => {
      const optimistic = { ...item, ...patch };
      setItems((prev) => prev.map((i) => (i.id === item.id ? optimistic : i)));
      try {
        const { id, updatedAt, ...rest } = optimistic;
        void updatedAt;
        const res = await fetch("/api/inventory", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, ...rest }),
        });
        if (!res.ok) throw new Error("Ошибка сохранения");
        const updated = await res.json();
        setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
        window.dispatchEvent(new Event("equipment-changed"));
      } catch {
        setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
        toast.error("Не удалось сохранить изменение");
      }
    },
    [],
  );

  /**
   * Набор снаряжения: возвращаем состояния предметов пачкой. Меняем только то,
   * что действительно отличается, — лишних записей в базу не идёт.
   */
  const applyGearSet = useCallback(
    async (key: GearSetKey, set: GearSet | undefined) => {
      const changes = planChanges(items, set);
      if (changes.length === 0) {
        toast.info(`Набор «${GEAR_SET_LABEL[key]}» уже надет`);
        return;
      }
      const loading = toast.loading(`Переодеваемся: ${changes.length}…`);
      for (const change of changes) {
        await patchItem(change.item, { state: change.state });
      }
      toast.dismiss(loading);
      const lost = missingCount(items, set);
      toast.success(
        `Набор «${GEAR_SET_LABEL[key]}» надет: изменено ${changes.length}` +
          (lost > 0 ? `. Предметов из набора уже нет: ${lost}` : ""),
      );
    },
    [items, patchItem],
  );

  const handleDelete = useCallback((item: InventoryItem) => {
    toast(`Удалить «${item.name}»?`, {
      action: {
        label: "Удалить",
        onClick: async () => {
          const loadingId = toast.loading("Удаляем...");
          try {
            const res = await fetch(`/api/inventory?id=${item.id}`, {
              method: "DELETE",
            });
            if (!res.ok) throw new Error("Ошибка удаления");
            setItems((prev) => prev.filter((i) => i.id !== item.id));
            toast.success("Удалено", { id: loadingId });
          } catch {
            toast.error("Ошибка удаления", { id: loadingId });
          }
        },
      },
      cancel: { label: "Отмена", onClick: () => {} },
    });
  }, []);

  const handleSell = useCallback((item: InventoryItem) => {
    const totalPrice = Math.floor(item.price * item.quantity * 0.8);
    toast(`Продать «${item.name}» ×${item.quantity} за ${totalPrice} м?`, {
      action: {
        label: "Продать",
        onClick: async () => {
          const loadingId = toast.loading("Продаём...");
          try {
            const res = await fetch("/api/inventory/sell", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: item.id, quantity: item.quantity }),
            });
            if (!res.ok) {
              const err = await res.json();
              throw new Error(err.error || "Ошибка продажи");
            }
            const data = await res.json();
            const gained = data?.price ?? totalPrice;
            setItems((prev) =>
              prev
                .filter((i) => i.id !== item.id)
                .map((i) =>
                  isCoin(i) ? { ...i, quantity: i.quantity + gained } : i,
                ),
            );
            window.dispatchEvent(new Event("equipment-changed"));
            toast.success(`Продано за ${gained} м`, { id: loadingId });
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Ошибка продажи", {
              id: loadingId,
            });
          }
        },
      },
      cancel: { label: "Отмена", onClick: () => {} },
    });
  }, []);

  const regularItems = useMemo(() => items.filter((i) => !isCoin(i)), [items]);

  const coinItems = useMemo(() => items.filter((i) => isCoin(i)), [items]);

  const filteredItems = useMemo(() => {
    if (!filterCategory) return regularItems;
    return regularItems.filter((i) => i.category === filterCategory);
  }, [regularItems, filterCategory]);

  const groupedItems = useMemo(() => {
    if (filterCategory) return null;
    const groups: Record<ItemCategory, InventoryItem[]> = {
      weapon: [],
      armor: [],
      potion: [],
      alchemical: [],
      talisman: [],
      scroll: [],
      magic_item: [],
      gear: [],
      other: [],
    };
    for (const item of regularItems) {
      if (groups[item.category]) {
        groups[item.category].push(item);
      } else {
        groups.other.push(item);
      }
    }
    return groups;
  }, [regularItems, filterCategory]);

  const totalItems = regularItems.reduce((sum, i) => sum + i.quantity, 0);

  const totalCoins = coinItems.reduce((sum, i) => sum + i.quantity, 0);

  const strMod = abilityMod(strength);

  // Нагрузка считается по всему инвентарю, включая монеты (1000 монет = 1 Груз).
  const encumbrance = useMemo(
    () => inventoryEncumbrance(items, strMod),
    [items, strMod],
  );

  const investedNow = useMemo(
    () => items.filter((i) => i.invested).length,
    [items],
  );

  const containers = useMemo(() => items.filter((i) => i.isContainer), [items]);

  // Сумка хранения не бездонна: сверх вместимости предупреждаем.
  const overfilled = useMemo(
    () =>
      containers.filter((c) =>
        bagOfHoldingOverfilled(toBulkItem(c), toBulkItems(items)),
      ),
    [containers, items],
  );

  const runeTransfer = useCallback(
    async (source: InventoryItem, targetId: string) => {
      const target = items.find((i) => i.id === targetId);
      if (!target) return;
      const moved = transferRunes(source, target);
      if (!moved) {
        toast.error("Руны нельзя перенести на этот предмет");
        return;
      }
      await patchItem(source, moved.from);
      await patchItem(target, moved.to);
      toast.success(`Руны перенесены на «${moved.to.name}»`);
    },
    [items, patchItem],
  );

  const handleCategoryChange = useCallback((value: string | null) => {
    if (!value) return;
    const parsed = itemCategoryEnum.safeParse(value);
    if (parsed.success) {
      setForm((f) => ({ ...f, category: parsed.data }));
    }
  }, []);

  if (!loaded) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-8">
            <div className="h-6 bg-muted rounded animate-pulse" />
          </CardContent>
        </Card>
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-16 bg-muted rounded animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="ring-1 ring-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Package className="h-5 w-5 text-accent" />
            </div>
            <div>
              <div className="t-body text-muted-foreground">
                Всего предметов
              </div>
              <div className="text-xl font-bold text-primary">{totalItems}</div>
            </div>
          </CardContent>
        </Card>
        <Card
          className={`ring-1 ${
            encumbrance.status === "NORMAL"
              ? "ring-border"
              : "ring-destructive/60"
          }`}
          data-testid="bulk-card"
        >
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Weight
                className={`h-5 w-5 ${
                  encumbrance.status === "NORMAL"
                    ? "text-accent"
                    : "text-destructive"
                }`}
              />
            </div>
            <div className="min-w-0">
              <div className="t-body text-muted-foreground">Нагрузка</div>
              <div className="text-xl font-bold text-primary">
                <span data-testid="bulk-total">
                  {formatBulk(encumbrance.totalTenths)}
                </span>
                <span className="t-body font-normal text-muted-foreground">
                  {" "}
                  / {encumbrance.limits.encumberedThreshold}
                </span>
              </div>
              <div
                className={`t-caption ${
                  encumbrance.status === "NORMAL"
                    ? "text-muted-foreground"
                    : "text-destructive"
                }`}
                data-testid="bulk-status"
                title={encumbranceHint(encumbrance)}
              >
                {encumbranceLabels[encumbrance.status]}
                {encumbrance.status !== "NORMAL" &&
                  ` · ${encumbranceHint(encumbrance)}`}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="ring-1 ring-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Coins className="h-5 w-5 text-accent" />
            </div>
            <div>
              <div className="t-body text-muted-foreground">Монеты</div>
              <div className="text-xl font-bold text-primary">{totalCoins}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <GearSetsPanel items={items} onApply={applyGearSet} />

      {overfilled.length > 0 && (
        <Card
          className="ring-1 ring-destructive/60"
          data-testid="bag-overfilled"
        >
          <CardContent className="p-4 t-body text-destructive">
            Сумка хранения переполнена:{" "}
            {overfilled.map((c) => `«${c.name}»`).join(", ")}. В неё помещается
            25 Груза — лишнее нужно вынуть, иначе содержимое считается как
            обычный груз.
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant={filterCategory === null ? "default" : "outline"}
          size="sm"
          onClick={() => setFilterCategory(null)}
          className="max-sm:min-h-[44px]"
        >
          Все
        </Button>
        {categoryOrder.map((cat) => {
          const Icon = categoryIcons[cat];
          return (
            <Button
              key={cat}
              variant={filterCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() =>
                setFilterCategory(filterCategory === cat ? null : cat)
              }
              className="max-sm:min-h-[44px]"
            >
              <Icon className="h-4 w-4 mr-1.5" />
              {categoryLabels[cat]}
            </Button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-xl font-semibold text-foreground">Предметы</h2>
        <Button onClick={openAdd} className="max-sm:min-h-[44px]">
          <Plus className="h-4 w-4 mr-2" />
          Добавить предмет
        </Button>
      </div>

      {regularItems.length === 0 ? (
        <Card className="ring-1 ring-border">
          <CardContent className="p-12 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
              <Package className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground mb-4">Инвентарь пуст</p>
            <Button variant="outline" onClick={openAdd}>
              <Plus className="h-4 w-4 mr-2" />
              Добавить первый предмет
            </Button>
          </CardContent>
        </Card>
      ) : groupedItems ? (
        categoryOrder.map((cat) => {
          const groupItems = groupedItems[cat];
          if (groupItems.length === 0) return null;
          const GroupIcon = categoryIcons[cat];
          return (
            <div key={cat} className="space-y-3">
              <h3 className="flex items-center gap-2 text-lg font-semibold text-primary border-b border-border pb-2">
                <GroupIcon className="h-5 w-5" />
                {categoryLabels[cat]}
                <span className="t-body font-normal text-muted-foreground">
                  ({groupItems.length})
                </span>
              </h3>
              {groupItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                  onSell={handleSell}
                  onPatch={patchItem}
                  investAvailable={investedNow < MAX_INVESTED_PER_DAY}
                  containers={containers}
                  runeTargets={transferTargets(item, regularItems)}
                  onTransferRunes={runeTransfer}
                />
              ))}
            </div>
          );
        })
      ) : filteredItems.length === 0 ? (
        <Card className="ring-1 ring-border">
          <CardContent className="p-12 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
              <Package className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">
              Нет предметов в этой категории
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onEdit={openEdit}
              onDelete={handleDelete}
              onSell={handleSell}
              onPatch={patchItem}
              investAvailable={investedNow < MAX_INVESTED_PER_DAY}
              containers={containers}
              runeTargets={transferTargets(item, regularItems)}
              onTransferRunes={runeTransfer}
            />
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[85dvh] grid-rows-[auto_1fr_auto] p-0 gap-0">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>
              {editingId ? "Редактировать предмет" : "Новый предмет"}
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto px-6 py-4 min-h-0">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Название</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="category">Категория</Label>
                <Select
                  value={form.category}
                  onValueChange={handleCategoryChange}
                >
                  <SelectTrigger id="category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOrder.map((cat) => {
                      const Icon = categoryIcons[cat];
                      return (
                        <SelectItem key={cat} value={cat}>
                          <span className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {categoryLabels[cat]}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="equipSlot">Слот экипировки</Label>
                <Select
                  value={form.equipSlot ?? "__none"}
                  onValueChange={(v) => {
                    if (v === "__none") {
                      setForm((f) => ({ ...f, equipSlot: null }));
                    } else {
                      const parsed = equipSlotEnum.safeParse(v);
                      if (parsed.success) {
                        setForm((f) => ({ ...f, equipSlot: parsed.data }));
                      }
                    }
                  }}
                >
                  <SelectTrigger id="equipSlot">
                    <SelectValue placeholder="Не экипируется" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">
                      <span>Не экипируется</span>
                    </SelectItem>
                    {(
                      Object.keys(equipSlotLabels) as Array<
                        keyof typeof equipSlotLabels
                      >
                    ).map((key) => (
                      <SelectItem key={key} value={key}>
                        {equipSlotLabels[key]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="quantity">Количество</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min={0}
                    value={form.quantity}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        quantity: Math.max(0, parseInt(e.target.value) || 0),
                      }))
                    }
                    className="hide-number-spinner"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bulk">Груз (в лёгких)</Label>
                  <Input
                    id="bulk"
                    type="number"
                    min={0}
                    step={1}
                    value={form.bulkTenths}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        bulkTenths: Math.max(0, parseInt(e.target.value) || 0),
                      }))
                    }
                    className="hide-number-spinner"
                  />
                  <p className="t-caption text-muted-foreground">
                    10 л = 1 Груз. Сейчас: {formatBulk(form.bulkTenths)}
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Где предмет</Label>
                <div className="flex gap-2">
                  {itemStateOrder.map((st) => (
                    <Button
                      key={st}
                      type="button"
                      size="sm"
                      variant={form.state === st ? "default" : "outline"}
                      onClick={() => setForm((f) => ({ ...f, state: st }))}
                      className="max-sm:min-h-[44px]"
                    >
                      {itemStateLabels[st]}
                    </Button>
                  ))}
                </div>
                <p className="t-caption text-muted-foreground">
                  Надетая броня весит на 1 Груз меньше, чем убранная в сумку.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>Контейнер</Label>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["", "Обычный предмет"],
                      ["backpack", "Рюкзак"],
                      ["bagOfHolding", "Сумка хранения"],
                    ] as const
                  ).map(([value, label]) => (
                    <Button
                      key={value || "none"}
                      type="button"
                      size="sm"
                      variant={
                        form.containerKind === value ? "default" : "outline"
                      }
                      onClick={() =>
                        setForm((f) => ({ ...f, containerKind: value }))
                      }
                      className="max-sm:min-h-[44px]"
                    >
                      {label}
                    </Button>
                  ))}
                </div>
                <p className="t-caption text-muted-foreground">
                  В надетом рюкзаке первые 2 Груза содержимого не в счёт. Сумка
                  хранения не весит вовсе — в пределах 25 Груза.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price">Цена (медяки)</Label>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      price: Math.max(0, parseInt(e.target.value) || 0),
                    }))
                  }
                  className="hide-number-spinner"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">Описание</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  rows={3}
                />
              </div>
            </div>
          </div>
          <DialogFooter className="px-6 pb-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Сохранение..." : editingId ? "Сохранить" : "Добавить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ItemCard({
  item,
  onEdit,
  onDelete,
  onSell,
  onPatch,
  investAvailable,
  containers,
  runeTargets,
  onTransferRunes,
}: {
  item: InventoryItem;
  onEdit: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
  onSell: (item: InventoryItem) => void;
  onPatch: (item: InventoryItem, patch: Partial<InventoryItem>) => void;
  investAvailable: boolean;
  containers: InventoryItem[];
  runeTargets: InventoryItem[];
  onTransferRunes: (source: InventoryItem, targetId: string) => void;
}) {
  const catColor =
    categoryColors[item.category] ?? "bg-muted text-muted-foreground";
  const state = itemStateOf(item);
  const coins = isCoinItem(item);
  const canInvest = item.category === "magic_item";
  const runes = runesOf(item);
  const runed = hasRunes(item);
  // В контейнер нельзя положить его самого — и другой контейнер тоже.
  const placements = containers.filter((c) => c.id !== item.id);
  const insideOf = item.containerId
    ? containers.find((c) => c.id === item.containerId)
    : null;

  return (
    <Card className="ring-1 ring-border card-hover">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${catColor}`}
            >
              {renderItemIcon(item.icon)}
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-foreground truncate">
                {item.name}
              </h3>
              {item.description && (
                <p className="t-body text-muted-foreground mt-0.5 line-clamp-2">
                  {item.description}
                </p>
              )}
              {item.isContainer && item.containerKind && (
                <span className="mt-1 mr-1 inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 t-caption font-medium uppercase tracking-wider text-accent">
                  <Backpack className="h-3 w-3" />
                  {containerKindLabels[item.containerKind]}
                </span>
              )}
              {item.equipSlot && (
                <span className="inline-block mt-1 t-caption uppercase tracking-wider font-medium text-accent bg-muted rounded px-1.5 py-0.5">
                  {equipSlotLabels[item.equipSlot] ?? item.equipSlot}
                </span>
              )}
              <div className="flex gap-4 mt-2 t-body text-muted-foreground">
                <span>
                  Кол-во: <strong>{item.quantity}</strong>
                </span>
                <span>
                  Груз:{" "}
                  <strong data-testid="item-bulk">
                    {formatItemBulk(item)}
                  </strong>
                </span>
                {item.price > 0 && (
                  <span>
                    Цена: <strong>{item.price} м</strong>
                  </span>
                )}
              </div>
              {!coins && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {itemStateOrder.map((st) => (
                    <Button
                      key={st}
                      type="button"
                      size="sm"
                      variant={state === st ? "default" : "outline"}
                      aria-label={`${itemStateLabels[st]}: ${item.name}`}
                      onClick={() => onPatch(item, { state: st })}
                      className="h-7 px-2 t-caption max-sm:min-h-[36px]"
                    >
                      {itemStateLabels[st]}
                    </Button>
                  ))}
                  {placements.length > 0 && !item.isContainer && (
                    <select
                      aria-label={`Куда убрать: ${item.name}`}
                      value={insideOf?.id ?? ""}
                      onChange={(e) =>
                        onPatch(item, { containerId: e.target.value || null })
                      }
                      className="h-7 rounded-md border border-input bg-background px-1.5 t-caption max-sm:min-h-[36px]"
                    >
                      <option value="">Не в контейнере</option>
                      {placements.map((c) => (
                        <option key={c.id} value={c.id}>
                          В «{c.name}»
                        </option>
                      ))}
                    </select>
                  )}
                  {canInvest && (
                    <Button
                      type="button"
                      size="sm"
                      variant={item.invested ? "default" : "outline"}
                      aria-label={`Активировать: ${item.name}`}
                      disabled={!item.invested && !investAvailable}
                      onClick={() =>
                        onPatch(item, { invested: !item.invested })
                      }
                      className="h-7 px-2 t-caption max-sm:min-h-[36px]"
                    >
                      {item.invested ? "Активирован" : "Активировать"}
                    </Button>
                  )}
                </div>
              )}
              {runed && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {Object.entries(runes).map(([slotKey, value]) => (
                    <span
                      key={slotKey}
                      data-testid={`rune-${item.id}`}
                      className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 t-caption font-medium text-accent"
                    >
                      <Gem className="h-3 w-3" />
                      {runeLabel(slotKey, value)}
                    </span>
                  ))}
                  {runeTargets.length > 0 && (
                    <select
                      aria-label={`Перенести руны: ${item.name}`}
                      value=""
                      onChange={(e) => {
                        if (e.target.value)
                          onTransferRunes(item, e.target.value);
                      }}
                      className="h-7 rounded-md border border-input bg-background px-1.5 t-caption max-sm:min-h-[36px]"
                    >
                      <option value="">Перенести руны…</option>
                      {runeTargets.map((t) => (
                        <option key={t.id} value={t.id}>
                          На «{t.name}»
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
              {!runed && canHaveRunes(item) && item.equipSlot && (
                <p className="mt-2 t-caption text-muted-foreground">
                  Рун нет — их наносят в разделе «Экипировка».
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(item)}
              aria-label={`Изменить: ${item.name}`}
              title="Изменить"
              className="max-sm:min-h-[44px] max-sm:min-w-[44px]"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSell(item)}
              aria-label={`Продать: ${item.name}`}
              title="Продать"
              className="text-primary hover:text-primary max-sm:min-h-[44px] max-sm:min-w-[44px]"
            >
              <Banknote className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(item)}
              aria-label={`Удалить: ${item.name}`}
              title="Удалить"
              className="text-destructive hover:text-destructive max-sm:min-h-[44px] max-sm:min-w-[44px]"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const categoryColors: Record<ItemCategory, string> = {
  weapon: "bg-muted text-accent",
  armor: "bg-muted text-accent",
  potion: "bg-muted text-accent",
  alchemical: "bg-muted text-accent",
  talisman: "bg-muted text-accent",
  scroll: "bg-muted text-accent",
  magic_item: "bg-muted text-accent",
  gear: "bg-muted text-muted-foreground",
  other: "bg-muted text-muted-foreground",
};


/**
 * Наборы снаряжения: «походный» и «боевой».
 *
 * Перед боем оружие достают из сумки, после боя убирают — и каждый раз по
 * одному предмету. Набор запоминает раскладку целиком и возвращает её одним
 * нажатием. Наборы живут в памяти устройства: это привычка стола, а не запись
 * в персонаже.
 */
function GearSetsPanel({
  items,
  onApply,
}: {
  items: InventoryItem[];
  onApply: (key: GearSetKey, set: GearSet | undefined) => void;
}) {
  const sets = useSyncExternalStore(
    subscribeGearSets,
    getGearSetsSnapshot,
    getGearSetsServerSnapshot,
  );

  if (items.length === 0) return null;

  const save = (key: GearSetKey) => {
    const set = captureSet(items, new Date().toISOString());
    saveGearSets(saveSet(loadGearSets(), key, set));
    toast.success(
      `Набор «${GEAR_SET_LABEL[key]}» запомнен: ${describeSet(set)}`,
    );
  };

  return (
    <Card className="ring-1 ring-border" data-testid="gear-sets">
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Sword className="h-4 w-4 text-primary" />
          <span className="t-body font-semibold">Наборы снаряжения</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {GEAR_SET_KEYS.map((key) => {
            const set = sets[key];
            return (
              <div key={key} className="rounded-lg border p-2">
                <div className="t-body font-medium">{GEAR_SET_LABEL[key]}</div>
                <div className="t-caption text-muted-foreground">
                  {set ? describeSet(set) : GEAR_SET_HINT[key]}
                </div>
                <div className="mt-1.5 flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 flex-1 px-2 t-caption"
                    aria-label={`Запомнить набор: ${GEAR_SET_LABEL[key]}`}
                    onClick={() => save(key)}
                  >
                    Запомнить
                  </Button>
                  <Button
                    size="sm"
                    className="h-7 flex-1 px-2 t-caption"
                    disabled={!set}
                    aria-label={`Надеть набор: ${GEAR_SET_LABEL[key]}`}
                    onClick={() => onApply(key, set)}
                  >
                    Надеть
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        <p className="t-caption text-muted-foreground">
          «Запомнить» сохраняет, что сейчас надето, в руках и в сумке. «Надеть»
          возвращает эту раскладку — предметы, купленные позже, останутся как
          есть.
        </p>
      </CardContent>
    </Card>
  );
}
