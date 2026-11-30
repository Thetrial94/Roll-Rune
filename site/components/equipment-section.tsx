"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Shield,
  Sword,
  Crosshair,
  Bell,
  Footprints,
  Hand,
  CircleSlash,
  HatGlasses,
  Diamond,
  Package,
  X,
  ChevronDown,
  ChevronUp,
  WandSparkles,
  Plus,
  ShoppingCart,
  Coins,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  EquipmentState,
  EquipmentSlot,
  EquipSlotType,
  InventoryItem,
} from "@/lib/models";
import { EquipmentRuneDialog } from "@/components/equipment-rune-dialog";
import {
  weaponRuneSlots,
  armorRuneSlots,
  shopData,
  type ShopItem,
} from "@/lib/data";
import { getShopEquipSlot, parsePriceToCopper, purchasePayload } from "@/lib/shop-purchase";

type SlotInfo = {
  key: EquipmentSlot;
  label: string;
  /**
   * Короткая подпись пустого гнезда.
   *
   * Заголовок группы уже говорит «Оружие ближнего боя», и повторять это в
   * плитке негде: в половину ширины телефона влезало «Оружие бл…».
   */
  short: string;
  icon: React.ReactNode;
  acceptType: EquipSlotType;
};

const SLOTS: SlotInfo[] = [
  {
    key: "armor",
    label: "Броня",
    short: "Пусто",
    icon: <Shield className="h-5 w-5" />,
    acceptType: "armor",
  },
  {
    key: "melee_1",
    label: "Оружие ближнего боя 1",
    short: "Рука 1",
    icon: <Sword className="h-5 w-5" />,
    acceptType: "melee",
  },
  {
    key: "melee_2",
    label: "Оружие ближнего боя 2",
    short: "Рука 2",
    icon: <Sword className="h-5 w-5" />,
    acceptType: "melee",
  },
  {
    key: "ranged",
    label: "Оружие дальнего боя",
    short: "Пусто",
    icon: <Crosshair className="h-5 w-5" />,
    acceptType: "ranged",
  },
  {
    key: "amulet",
    label: "Амулет",
    short: "Пусто",
    icon: <Bell className="h-5 w-5" />,
    acceptType: "amulet",
  },
  {
    key: "boots",
    label: "Сапоги",
    short: "Пусто",
    icon: <Footprints className="h-5 w-5" />,
    acceptType: "boots",
  },
  {
    key: "gloves",
    label: "Перчатки",
    short: "Пусто",
    icon: <Hand className="h-5 w-5" />,
    acceptType: "gloves",
  },
  {
    key: "belt",
    label: "Пояс",
    short: "Пусто",
    icon: <CircleSlash className="h-5 w-5" />,
    acceptType: "belt",
  },
  {
    key: "hat",
    label: "Шляпа",
    short: "Пусто",
    icon: <HatGlasses className="h-5 w-5" />,
    acceptType: "hat",
  },
  {
    key: "ring_1",
    label: "Кольцо 1",
    short: "Кольцо 1",
    icon: <Diamond className="h-5 w-5" />,
    acceptType: "ring",
  },
  {
    key: "ring_2",
    label: "Кольцо 2",
    short: "Кольцо 2",
    icon: <Diamond className="h-5 w-5" />,
    acceptType: "ring",
  },
];

const slotGroupLabels: Record<string, string> = {
  armor: "Броня",
  melee: "Оружие ближнего боя",
  ranged: "Оружие дальнего боя",
  amulet: "Амулеты",
  boots: "Сапоги",
  gloves: "Перчатки",
  belt: "Пояса",
  hat: "Шляпы",
  ring: "Кольца",
};

const slotGroupIcons: Record<string, React.ReactNode> = {
  armor: <Shield className="h-5 w-5" />,
  melee: <Sword className="h-5 w-5" />,
  ranged: <Crosshair className="h-5 w-5" />,
  amulet: <Bell className="h-5 w-5" />,
  boots: <Footprints className="h-5 w-5" />,
  gloves: <Hand className="h-5 w-5" />,
  belt: <CircleSlash className="h-5 w-5" />,
  hat: <HatGlasses className="h-5 w-5" />,
  ring: <Diamond className="h-5 w-5" />,
};

export function EquipmentSection() {
  const [equipment, setEquipment] = useState<EquipmentState | null>(null);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [selectDialog, setSelectDialog] = useState<{
    slot: EquipmentSlot;
    acceptType: EquipSlotType;
  } | null>(null);
  const [runeDialog, setRuneDialog] = useState<{
    slot: EquipmentSlot;
    item: InventoryItem;
    runes: Record<string, string>;
  } | null>(null);
  const [buying, setBuying] = useState<string | null>(null);

  const loadData = useCallback(() => {
    return Promise.all([fetch("/api/equipment"), fetch("/api/inventory")])
      .then(async ([equipRes, invRes]) => {
        if (!equipRes.ok || !invRes.ok) throw new Error("Не удалось загрузить экипировку");
        const [equipData, invData] = await Promise.all([equipRes.json(), invRes.json()]);
        setEquipment(equipData);
        setInventoryItems(Array.isArray(invData) ? invData : []);
      })
      .catch(() => {
        setEquipment(null);
        setInventoryItems([]);
      })
      .finally(() => { setLoaded(true); });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Обновляем экипировку, если предмет был продан из инвентаря.
  useEffect(() => {
    const onEquipmentChanged = () => loadData();
    window.addEventListener("equipment-changed", onEquipmentChanged);
    return () =>
      window.removeEventListener("equipment-changed", onEquipmentChanged);
  }, [loadData]);

  const handleEquip = useCallback(
    async (slot: EquipmentSlot, itemId: string) => {
      const id = toast.loading("Экипируем...");
      try {
        const res = await fetch("/api/equipment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "equip", itemId, slot }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Ошибка экипировки");
        }
        const updated = await res.json();
        setEquipment(updated);
        toast.success("Экипировано", { id });
        setSelectDialog(null);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Ошибка экипировки", {
          id,
        });
      }
    },
    []
  );

  const handleUnequip = useCallback(async (slot: EquipmentSlot) => {
    const id = toast.loading("Снимаем...");
    try {
      const res = await fetch("/api/equipment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unequip", slot }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка снятия");
      }
      const updated = await res.json();
      setEquipment(updated);
      toast.success("Снято", { id });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка снятия", { id });
    }
  }, []);

  const handleSetRunes = useCallback(
    async (slot: EquipmentSlot, runes: Record<string, string>) => {
      const id = toast.loading("Сохраняем руны...");
      try {
        const res = await fetch("/api/equipment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "set-runes", slot, runes }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Ошибка сохранения рун");
        }
        const updated = await res.json();
        setEquipment(updated);
        toast.success("Руны установлены", { id });
        setRuneDialog(null);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Ошибка сохранения рун", {
          id,
        });
      }
    },
    []
  );

  const openRuneDialog = useCallback(
    (slot: EquipmentSlot, item: InventoryItem) => {
      const currentRunes = equipment?.runes?.[slot] ?? {};
      setRuneDialog({ slot, item, runes: { ...currentRunes } });
    },
    [equipment]
  );

  const getRuneLabel = (slotKey: string, value: string): string => {
    const allSlots = [...weaponRuneSlots, ...armorRuneSlots];
    for (const slot of allSlots) {
      if (slot.key === slotKey) {
        const choice = slot.choices.find((c) => c.value === value);
        if (choice) return choice.label;
      }
    }
    return value;
  };

  const hasRunes = (slot: EquipmentSlot): boolean => {
    const runes = equipment?.runes?.[slot];
    return runes != null && Object.keys(runes).length > 0;
  };

  const getRuneEntries = (slot: EquipmentSlot): [string, string][] => {
    const runes = equipment?.runes?.[slot];
    if (!runes) return [];
    return Object.entries(runes);
  };

  const availableItems = useMemo(() => {
    if (!selectDialog) return [];
    const { acceptType } = selectDialog;
    return inventoryItems.filter((item) => {
      if (item.quantity < 1) return false;
      if (acceptType === "melee") {
        return item.equipSlot === "melee";
      }
      if (acceptType === "ring") {
        return item.equipSlot === "ring";
      }
      return item.equipSlot === acceptType;
    });
  }, [selectDialog, inventoryItems]);

  /**
   * Кошелёк: монеты лежат отдельной строкой инвентаря. Нужен, чтобы не
   * предлагать купить то, на что не хватает, — и чтобы сказать об этом до
   * нажатия, а не отказом сервера после.
   */
  const purse = useMemo(() => {
    const coins = inventoryItems.find(
      (i) => i.name.includes("монет") || (i.category === "other" && i.icon === "Coins"),
    );
    return coins?.quantity ?? 0;
  }, [inventoryItems]);

  /**
   * Витрина под гнездо: что из магазина сюда вообще надевается.
   *
   * Гнездо предлагает только то, что покупка потом положит в это же гнездо:
   * и список, и покупка спрашивают об этом одну и ту же `getShopEquipSlot`.
   * Дороже кошелька показываем тоже — но кнопкой, на которую нельзя нажать:
   * игрок видит, к чему копить.
   */
  const shopOffers = useMemo(() => {
    if (!selectDialog) return [];
    const { acceptType } = selectDialog;
    const owned = new Set(inventoryItems.map((i) => i.name));
    return shopData
      .filter((item) => getShopEquipSlot(item) === acceptType)
      .filter((item) => !owned.has(item.name))
      .map((item) => ({ item, cost: parsePriceToCopper(item.price) }))
      .sort((a, b) => a.cost - b.cost);
  }, [selectDialog, inventoryItems]);

  const handleBuyAndEquip = useCallback(
    async (slot: EquipmentSlot, item: ShopItem) => {
      setBuying(item.slug);
      const id = toast.loading(`Покупаем «${item.name}»…`);
      try {
        const bought = await fetch("/api/shop/purchase", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(purchasePayload(item)),
        });
        if (!bought.ok) {
          const e = await bought.json();
          throw new Error(e.error || "Не вышло купить");
        }
        const created: InventoryItem = await bought.json();
        const res = await fetch("/api/equipment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "equip", itemId: created.id, slot }),
        });
        if (!res.ok) {
          const e = await res.json();
          // Предмет уже куплен и лежит в сумке — об этом надо сказать прямо,
          // иначе игрок решит, что монеты пропали зря.
          throw new Error(
            `${e.error || "Не вышло надеть"}. Предмет куплен и лежит в сумке.`,
          );
        }
        setEquipment(await res.json());
        toast.success(`«${item.name}» куплен и надет`, { id });
        setSelectDialog(null);
        await loadData();
        window.dispatchEvent(new Event("equipment-changed"));
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Не вышло купить", { id });
        await loadData();
      } finally {
        setBuying(null);
      }
    },
    [loadData],
  );

  const equippedItemNames = useMemo(() => {
    const map: Record<string, InventoryItem> = {};
    for (const item of inventoryItems) {
      map[item.id] = item;
    }
    return map;
  }, [inventoryItems]);

  if (!loaded) {
    return (
      <Card className="ring-1 ring-border">
        <CardContent className="p-6">
          <div className="h-6 bg-muted rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  const groupedSlots: Record<string, SlotInfo[]> = {};
  for (const slot of SLOTS) {
    const group = slot.acceptType ?? "other";
    if (!groupedSlots[group]) groupedSlots[group] = [];
    groupedSlots[group].push(slot);
  }

  return (
    <Card className="ring-1 ring-border">
      <CardHeader
        className="p-4 cursor-pointer select-none flex flex-row items-center justify-between"
        onClick={() => setCollapsed((c) => !c)}
      >
        <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Package className="h-5 w-5" />
          Экипировка
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          aria-label={collapsed ? "Развернуть экипировку" : "Свернуть экипировку"}
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronUp className="h-4 w-4" />
          )}
        </Button>
      </CardHeader>
      {/* Гнёзда группами. На телефоне группы идут одна под другой, но от
          планшета встают сеткой: девять групп в столбик — это полторы тысячи
          точек прокрутки ради девяти надписей «Пусто», а места по бокам
          хватало на три столбца. Группа с двумя руками занимает две клетки:
          иначе «Рука 1» и «Рука 2» разъезжаются по разным столбцам и
          перестают читаться парой. */}
      {!collapsed && (
        <CardContent className="grid gap-x-4 gap-y-4 px-4 pb-4 pt-0 sm:grid-cols-2 xl:grid-cols-3">
          {Object.entries(groupedSlots).map(([group, groupSlots]) => (
            <div key={group} className={groupSlots.length > 1 ? "sm:col-span-2" : ""}>
              <h4 className="flex items-center gap-2 t-body font-medium text-accent mb-2 border-b border-accent pb-1">
                {slotGroupIcons[group]}
                {slotGroupLabels[group]}
              </h4>
              {/* Пустые гнёзда — компактные плитки по две в ряд: раньше каждое
                  занимало полную строку с надписью «Пусто — нажмите чтобы
                  экипировать», и девять пустых гнёзд съедали весь экран
                  телефона, а сами предметы начинались далеко внизу. */}
              <div
                className={`grid grid-cols-2 gap-2 ${
                  groupSlots.length > 1 ? "" : "sm:grid-cols-1"
                }`}
              >
                {groupSlots.map((slot) => {
                  const equippedId = equipment?.slots[slot.key] ?? null;
                  const equippedItem = equippedId
                    ? equippedItemNames[equippedId]
                    : null;

                  return (
                    equippedItem ? (
                      <div
                        key={slot.key}
                        className="col-span-2 flex items-center gap-3 rounded-lg border border-accent bg-accent/10 p-2.5 min-h-[44px] sm:col-span-1"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent/10 text-accent">
                          {slot.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="t-body font-medium text-foreground truncate">
                                {equippedItem.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {(equippedItem.category === "weapon" ||
                                  equippedItem.category === "armor") && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 t-caption text-muted-foreground hover:text-accent gap-1"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openRuneDialog(slot.key, equippedItem);
                                    }}
                                  >
                                    <WandSparkles className="h-3 w-3" />
                                    Руны
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 w-7 p-0 shrink-0 text-muted-foreground hover:text-destructive"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUnequip(slot.key);
                                  }}
                                >
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                            {hasRunes(slot.key) && (
                              <div className="flex flex-wrap gap-1">
                                {getRuneEntries(slot.key).map(([key, val]) => (
                                  <span
                                    key={key}
                                    className="inline-flex items-center rounded-full bg-accent/10 px-1.5 py-0.5 t-caption font-medium text-accent"
                                  >
                                    {getRuneLabel(key, val)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      // Пустое гнездо называет себя («Кольцо 1», «Пояс»), а не
                      // повторяет девять раз одну и ту же длинную подсказку, и
                      // нажимается целиком, а не только по тексту.
                      <button
                        key={slot.key}
                        type="button"
                        title={`Экипировать: ${slot.label}`}
                        aria-label={`Экипировать: ${slot.label}`}
                        className="tap-target flex items-center gap-2 rounded-lg border border-dashed border-border-strong px-2.5 py-2 text-left transition-colors hover:border-accent hover:bg-accent/10"
                        onClick={() =>
                          setSelectDialog({
                            slot: slot.key,
                            acceptType: slot.acceptType,
                          })
                        }
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground">
                          {slot.icon}
                        </span>
                        <span className="min-w-0 flex-1 truncate t-caption text-muted-foreground">
                          {slot.short}
                        </span>
                        <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      </button>
                    )
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>
      )}

      <Dialog
        open={selectDialog !== null}
        onOpenChange={(open) => {
          if (!open) setSelectDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-md max-h-[85dvh] grid-rows-[auto_1fr] p-0 gap-0">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>Выберите предмет</DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto px-6 py-4 min-h-0 space-y-4">
            <section className="space-y-2">
              <h3 className="t-rubric text-muted-foreground">В сумке</h3>
              {availableItems.length === 0 ? (
                <p className="t-caption text-muted-foreground py-2">
                  Подходящего в сумке нет — купите ниже.
                </p>
              ) : (
                availableItems.map((item) => (
                  <button
                    key={item.id}
                    className="press w-full text-left flex items-center gap-3 rounded-lg border border-accent p-3 hover:bg-accent/10 transition-colors"
                    onClick={() =>
                      selectDialog && handleEquip(selectDialog.slot, item.id)
                    }
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent/10 text-accent">
                      <Package className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="t-body font-medium text-foreground truncate">
                        {item.name}
                      </div>
                      <div className="t-caption text-muted-foreground">
                        {item.description?.slice(0, 60)}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </section>

            {/* Витрина под это же гнездо. Раньше пустое гнездо было тупиком:
                «Нет подходящих предметов в инвентаре» — и всё, за покупкой
                надо было уйти в магазин, найти там подходящее по разряду,
                вернуться в сумку и надеть. Теперь покупка и надевание —
                одно нажатие. */}
            {shopOffers.length > 0 && (
              <section className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="t-rubric text-muted-foreground">Купить в магазине</h3>
                  <span className="t-caption text-muted-foreground inline-flex items-center gap-1">
                    <Coins className="h-3 w-3" />
                    {purse} мм
                  </span>
                </div>
                {shopOffers.slice(0, 24).map(({ item, cost }) => {
                  const afford = cost <= purse;
                  return (
                    <button
                      key={item.slug}
                      disabled={!afford || buying !== null}
                      aria-label={`Купить и надеть: ${item.name}`}
                      className="press w-full text-left flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/60 disabled:opacity-45"
                      onClick={() =>
                        selectDialog && handleBuyAndEquip(selectDialog.slot, item)
                      }
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <ShoppingCart className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="t-body font-medium text-foreground truncate">
                          {item.name}
                        </div>
                        <div className="t-caption text-muted-foreground truncate">
                          {item.shortDescription?.slice(0, 60)}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 t-caption font-semibold ${
                          afford ? "text-accent" : "text-muted-foreground"
                        }`}
                      >
                        {item.price}
                      </span>
                    </button>
                  );
                })}
                {shopOffers.length > 24 && (
                  <p className="t-caption text-muted-foreground">
                    Показаны 24 самых дешёвых из {shopOffers.length}. Остальное —
                    в магазине.
                  </p>
                )}
              </section>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {runeDialog && (
        <EquipmentRuneDialog
          open={runeDialog !== null}
          onOpenChange={(open) => {
            if (!open) setRuneDialog(null);
          }}
          item={runeDialog.item}
          slot={runeDialog.slot}
          runes={runeDialog.runes}
          onSave={(runes) => handleSetRunes(runeDialog.slot, runes)}
        />
      )}
    </Card>
  );
}
