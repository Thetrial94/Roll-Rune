"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  Map as MapIcon,
  Plus,
  Trash2,
  Users,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Eraser,
  Brush,
  MousePointer2,
  Package,
  Image as ImageIcon,
  ImageDown,
  Heart,
  Cloud,
  CloudOff,
  Lightbulb,
  Home,
  Dices,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  MapTerrainCanvas,
  PropSwatch,
  TerrainSwatch,
} from "@/components/map-terrain-canvas";
import { PROP_LABEL, PROP_ORDER, type PropKind } from "@/lib/map-props";
import {
  artForCreature,
  tokenArtGallery,
  tokenArtLabel,
  tokenArtUrl,
  tokenImageUrl,
} from "@/lib/token-art";
import { BESTIARY_CREATURES } from "@/lib/bestiary-data";
import { GmTablePanel } from "@/components/gm-table-panel";
import type { TableMove } from "@/lib/table-moves";
import { applyPlayerMove } from "@/lib/table-move-apply";
import { activeName as activeCombatantName, conditionsByName, sameName } from "@/lib/token-marks";
import { ConditionMarks, TurnRing } from "@/components/token-marks";
import { playerBattle } from "@/lib/table-share";
import {
  getAreaServerSnapshot,
  getAreaSnapshot,
  subscribeArea,
} from "@/lib/battle-area-store";
import type { WallKind, WallSide } from "@/lib/map-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGm } from "@/components/gm-provider";
import { getActiveCampaign, campaignPartyMembers } from "@/lib/gm-store";
import {
  subscribeBattles,
  getBattlesSnapshot,
  getBattlesServerSnapshot,
  getCurrentBattle,
  updateBattleState,
  saveBattles,
  loadBattles,
} from "@/lib/battles-store";
import {
  pullTokensFromTracker,
  pushTokensToTracker,
  linkStats,
} from "@/lib/map-tracker-sync";
import {
  subscribeMaps,
  getMapsSnapshot,
  getMapsServerSnapshot,
  saveMaps,
  loadMaps,
  createMap,
  renameMap,
  resizeMap,
  addToken,
  moveToken,
  updateToken,
  removeToken,
  clearTokens,
  removeMap,
  setCurrentMap,
  getCurrentMap,
  mapsForCampaign,
  tokenCells,
  clampToken,
  distanceFeet,
  fillRect,
  outlineRect,
  clearPropsIn,
  fogRect,
  TOKEN_KIND_LABEL,
  TOKEN_SIZE_LABEL,
  TOKEN_ICONS,
  tokenGlyph,
  applyPreset,
  paintCell,
  setBaseTerrain,
  clearTerrain,
  setFog,
  activeLevel,
  addLevel,
  addProp,
  clearProps,
  levelCount,
  removeLevel,
  renameLevel,
  setLevel,
  tokensOnLevel,
  nearestEdge,
  setWall,
  toggleWallDoor,
  wallAt,
  WALL_LABEL,
  WALL_NOTE,
  WALL_ORDER,
  propAt,
  removeProp,
  fillFog,
  revealFrom,
  isHidden,
  isBlocked,
  lineOfSight,
  fogCount,
  toggleDoor,
  drawBuilding,
  BUILD_SHAPE_LABEL,
  BUILD_SHAPE_HINT,
  BUILD_SHAPE_ORDER,
  type BuildShape,
  setBackground,
  updateBackground,
  terrainAt,
  isDoor,
  isStairs,
  damageToken,
  replaceTokens,
  MAP_PRESETS,
  TERRAIN,
  TERRAIN_ORDER,
  MIN_COLS,
  MIN_ROWS,
  MAX_COLS,
  MAX_ROWS,
  type BattleMap,
  type MapToken,
  type TokenKind,
  type TokenSize,
  type Terrain,
} from "@/lib/map-store";
import { downloadMapPng } from "@/lib/map-export-browser";
import { GmScreen, GmLoading, GmNoCampaign } from "@/components/gm-screen";
import { ScreenHeader } from "@/components/screen";
import {
  isTokenHidden,
  EXPORT_MODE_LABEL,
  type ExportMode,
} from "@/lib/map-export";
import {
  fileToAvatar,
  fileToBackground,
  AVATAR_ACCEPT,
} from "@/lib/token-avatar";

/**
 * Инструменты поля: двигать фишки, красить местность, ставить здание, наводить
 * и снимать туман, открывать комнату по обзору.
 */
export type MapTool =
  | "move"
  | "paint"
  | "props"
  | "room"
  | "fog"
  | "unfog"
  | "reveal";

const TOOL_LABEL: Record<MapTool, string> = {
  move: "Фишки",
  paint: "Кисть",
  props: "Предметы",
  room: "Здание",
  fog: "Скрыть",
  unfog: "Открыть",
  reveal: "Осмотреть",
};

/**
 * Вкладки правой колонки.
 *
 * Порядок по тому, как часто в них заглядывают за столом: кисти и фишки — во
 * время игры, карта и стол — один раз при подготовке.
 */
export type PanelTab = "brush" | "tokens" | "map" | "table";

/** Что делает область — одной строкой: в меню, в полосе ожидания и в отчёте. */
const AREA_JOB_LABEL: Record<
  "fill" | "outline" | "unwall" | "props" | "fog" | "unfog",
  string
> = {
  fill: "Залить местностью",
  outline: "Обвести стенами",
  unwall: "Снять стены по контуру",
  props: "Убрать предметы",
  fog: "Скрыть туманом",
  unfog: "Открыть из-под тумана",
};

const PANEL_LABEL: Record<PanelTab, string> = {
  brush: "Кисти",
  tokens: "Фишки",
  map: "Карта",
  table: "Стол",
};

/** Сторона клетки в пикселях при стопроцентном масштабе. */
const CELL = 48;

const KIND_FILL: Record<TokenKind, string> = {
  player: "var(--color-primary)",
  ally: "var(--color-accent)",
  foe: "var(--color-destructive)",
  hazard: "#b45309",
  marker: "var(--color-muted-foreground)",
};

const KIND_ORDER: TokenKind[] = ["player", "ally", "foe", "hazard", "marker"];
const SIZE_ORDER: TokenSize[] = [
  "tiny",
  "small",
  "medium",
  "large",
  "huge",
  "gargantuan",
];

/**
 * Куда поставить новую фишку.
 *
 * Раньше состав группы вставал в нижний ряд карты, а участники боя — в
 * верхний, и оба ряда почти всегда оказывались за краем видимой области:
 * мастер нажимал кнопку и не видел ровно ничего. Теперь фишки встают вокруг
 * середины — там, где мастер и смотрит, — раскручиваясь спиралью, чтобы не
 * сесть друг на друга.
 */
function freeSpot(map: BattleMap, index: number): { x: number; y: number } {
  const cx = Math.floor(map.cols / 2);
  const cy = Math.floor(map.rows / 2);
  // Порядок обхода: сама середина, затем кольца вокруг неё.
  const ring = Math.ceil((Math.sqrt(index + 1) - 1) / 2);
  let seen = -1;
  for (let r = 0; r <= ring + 1; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (r > 0 && Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) continue;
        if (isBlocked(map, x, y)) continue;
        if (map.tokens.some((t) => t.x === x && t.y === y)) continue;
        seen += 1;
        if (seen === index) return { x, y };
      }
    }
  }
  return { x: cx, y: cy };
}

/** Символ значка фишки, если он выбран. */
function glyphOf(token: MapToken): string | null {
  return tokenGlyph(token.icon);
}

/** Первая буква имени — то, что видно на фишке. */
function initial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

export function GmMaps() {
  const { state: gm, ready } = useGm();
  const campaign = getActiveCampaign(gm);

  const maps = useSyncExternalStore(
    subscribeMaps,
    getMapsSnapshot,
    getMapsServerSnapshot,
  );
  const battles = useSyncExternalStore(
    subscribeBattles,
    getBattlesSnapshot,
    getBattlesServerSnapshot,
  );

  const campaignId = campaign?.id ?? null;
  const mine = useMemo(
    () => mapsForCampaign(maps, campaignId),
    [maps, campaignId],
  );

  const opened = getCurrentMap(maps);
  const current =
    opened && opened.campaignId === campaignId ? opened : (mine[0] ?? null);

  const [zoom, setZoom] = useState(1);
  // Правая колонка разложена по вкладкам, а не в столбик.
  //
  // Восемь блоков подряд давали две с половиной высоты экрана: «Фишки»,
  // «Подложка» и «Показать игрокам» оказывались далеко внизу, и до них надо
  // было крутить. Вкладки держат каждую группу в пределах одного экрана, а
  // инструмент и масштаб — то, что нужно постоянно, — вынесены в полосу над
  // полем и от вкладки не зависят.
  const [panel, setPanel] = useState<PanelTab>("brush");
  // Ряд заготовок раскрыт, только пока карт нет: дальше он прячется за кнопку.
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newTokenName, setNewTokenName] = useState("");
  const [newTokenKind, setNewTokenKind] = useState<TokenKind>("foe");
  // Поиск существа по бестиарию: противника ставят чаще всех остальных фишек,
  // а до сих пор его надо было вписывать руками — и без хитов, уровня и лица.
  const [foeQuery, setFoeQuery] = useState("");
  /**
   * Меню правой кнопки и выделение области.
   *
   * Обе вещи про одно: не бегать в правую колонку за каждым действием. Меню
   * открывается там, где мастер уже держит курсор, а область — то, чего не
   * хватало сильнее всего: комнату десять на десять красили кистью сто раз.
   */
  const [menu, setMenu] = useState<
    | {
        x: number;
        y: number;
        clientX: number;
        clientY: number;
        token: MapToken | null;
      }
    | null
  >(null);
  const [area, setArea] = useState<{
    a: { x: number; y: number };
    b: { x: number; y: number };
  } | null>(null);
  /** Что сделать с выделенным, когда рамку отпустят. */
  const [areaJob, setAreaJob] = useState<
    "fill" | "outline" | "unwall" | "props" | "fog" | "unfog" | null
  >(null);
  /** Клетка, куда встанет следующее существо из бестиария. */
  const [dropSpot, setDropSpot] = useState<{ x: number; y: number } | null>(null);
  /** Размер окна: по нему меню не уезжает за нижний и правый края. */
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });
  // Два режима работы с полем: двигать фишки или красить местность.
  const [tool, setTool] = useState<MapTool>("move");
  const [brush, setBrush] = useState<Terrain>("wall");
  const [prop, setProp] = useState<PropKind>("barrel");
  // Кисть стен: пока выбрана, кисть кладёт стену на ближайшую границу клетки,
  // а не красит саму клетку.
  const [edgeBrush, setEdgeBrush] = useState<WallKind | null>("wall");
  // Форма здания: прямоугольник или круглая башня.
  const [roomShape, setRoomShape] = useState<BuildShape>("room");
  // Последняя выбранная заготовка: по кнопке «Ещё вариант» она перестилается
  // заново — каждый раз с другими дорогами, реками и домами.
  const [lastPreset, setLastPreset] = useState<string>("");

  const apply = useCallback(
    (
      fn: (prev: ReturnType<typeof loadMaps>) => ReturnType<typeof loadMaps>,
    ) => {
      saveMaps(fn(loadMaps()));
    },
    [],
  );

  /*
   * Шаг игрока со стола. Правило проверки — общее с боевым экраном, поэтому
   * лежит в `lib/table-move-apply.ts`, а не написано здесь ещё раз.
   */
  const playerMove = useCallback(
    (move: TableMove) => {
      apply((prev) => applyPlayerMove(prev, move));
    },
    [apply],
  );

  const makeMap = useCallback(
    (preset?: string) => {
      apply((prev) =>
        createMap(prev, {
          name: preset
            ? undefined
            : `Карта ${mapsForCampaign(prev, campaignId).length + 1}`,
          campaignId,
          preset,
        }),
      );
    },
    [apply, campaignId],
  );

  const battle = getCurrentBattle(battles);
  // Область заклинания ставят на боевом экране, а на стол она уезжает отсюда.
  const publishedArea = useSyncExternalStore(
    subscribeArea,
    getAreaSnapshot,
    getAreaServerSnapshot,
  );

  /**
   * Трекер → карта. Мастер бил в трекере — фишки на карте это показывают.
   * Пишем только при расхождении, поэтому круга «карта правит трекер, трекер
   * правит карту» не возникает.
   */
  useEffect(() => {
    if (!current || !battle) return;
    const synced = pullTokensFromTracker(current, battle.state.order);
    if (synced === current) return;
    saveMaps(replaceTokens(loadMaps(), current.id, synced.tokens));
  }, [current, battle]);

  /** Карта → трекер: урон по фишке доходит до участника боя. */
  const pushToBattle = useCallback((tokens: MapToken[]) => {
    const state = loadBattles();
    const active = getCurrentBattle(state);
    if (!active) return;
    const order = pushTokensToTracker(active.state.order, tokens);
    if (order === active.state.order) return;
    saveBattles(
      updateBattleState(state, active.id, { ...active.state, order }),
    );
  }, []);

  /** Правка фишек: сохраняем карту и сразу отдаём хиты в трекер. */
  const applyTokens = useCallback(
    (fn: (prev: ReturnType<typeof loadMaps>) => ReturnType<typeof loadMaps>) => {
      if (!current) return;
      const next = fn(loadMaps());
      saveMaps(next);
      const updated = next.maps.find((m) => m.id === current.id);
      if (updated) pushToBattle(updated.tokens);
    },
    [current, pushToBattle],
  );

  /** Карта картинкой: раздатка игрокам или снимок для себя. */
  const exportPng = useCallback(
    async (mode: ExportMode) => {
      if (!current) return;
      try {
        const name = await downloadMapPng(current, { mode, scale: 2 });
        toast.success(`Картинка сохранена: ${name}`);
      } catch {
        toast.error("Не получилось нарисовать картинку");
      }
    },
    [current],
  );

  const hiddenTokens = useMemo(
    () =>
      current ? current.tokens.filter((t) => isTokenHidden(current, t)).length : 0,
    [current],
  );

  const link = useMemo(
    () =>
      current && battle
        ? linkStats(current, battle.state.order)
        : { linked: 0, loose: 0, drifted: 0 },
    [current, battle],
  );

  /** Ставит на карту всех участников текущего боя, кого там ещё нет. */
  const addFromBattle = useCallback(() => {
    if (!current) return;
    const order = battle?.state.order ?? [];
    if (order.length === 0) {
      toast.error("В трекере нет открытого боя");
      return;
    }
    const already = new Set(
      current.tokens.map((t) => t.combatantId).filter(Boolean) as string[],
    );
    const fresh = order.filter((c) => !already.has(c.id));
    if (fresh.length === 0) {
      toast.info("Все участники боя уже на карте");
      return;
    }
    apply((prev) => {
      let next = prev;
      fresh.forEach((c, i) => {
        next = addToken(next, current.id, {
          name: c.name,
          kind:
            c.kind === "player"
              ? "player"
              : c.kind === "hazard"
                ? "hazard"
                : "foe",
          ...freeSpot(current, i),
          combatantId: c.id,
          // Портрет из набора — по записи бестиария, из которой поставлен
          // участник. Мастеру не приходится выбирать картинку каждому гоблину.
          art: artForCreature(c.creatureId),
          // Хиты переезжают с участника: противника можно вести прямо на карте.
          hp: typeof c.hp === "number" ? c.hp : undefined,
          hpMax: typeof c.hpMax === "number" ? c.hpMax : undefined,
          icon:
            c.kind === "player"
              ? "sword"
              : c.kind === "hazard"
                ? "trap"
                : "goblin",
        });
      });
      return next;
    });
    toast.success(`Поставлено фишек: ${fresh.length}`);
  }, [apply, battle, current]);

  /** Ставит на карту состав группы — пригодится, когда боя ещё нет. */
  const addParty = useCallback(() => {
    if (!current || !campaign) return;
    const members = campaignPartyMembers(campaign);
    if (members.length === 0) {
      toast.error("В группе никого нет");
      return;
    }
    apply((prev) => {
      let next = prev;
      members.forEach((m, i) => {
        next = addToken(next, current.id, {
          name: m.name,
          kind: "player",
          ...freeSpot(current, i),
        });
      });
      return next;
    });
    toast.success(`Поставлено фишек: ${members.length}`);
  }, [apply, campaign, current]);

  // Начало прямоугольника здания: ставится первым нажатием.
  const roomAnchor = useRef<{ x: number; y: number } | null>(null);

  const handleCell = useCallback(
    (x: number, y: number, phase: "down" | "drag" | "up") => {
      if (!current) return;
      if (tool === "move") {
        if (phase !== "down") return;
        // Лестница ведёт на другой этаж: нажатие по ней — это подъём. Если
        // выше этажей нет, спускаемся, иначе по лестнице некуда было бы идти.
        if (isStairs(terrainAt(current, x, y))) {
          const up = current.level + 1;
          const target = up < levelCount(current) ? up : current.level - 1;
          if (target >= 0) apply((prev) => setLevel(prev, current.id, target));
          return;
        }
        apply((prev) => toggleDoor(prev, current.id, x, y));
        return;
      }
      if (tool === "fog" || tool === "unfog") {
        apply((prev) => setFog(prev, current.id, x, y, tool === "fog"));
        return;
      }
      if (tool === "reveal") {
        if (phase === "down")
          apply((prev) => revealFrom(prev, current.id, x, y));
        return;
      }
      if (tool === "room") {
        if (phase === "down") {
          roomAnchor.current = { x, y };
          return;
        }
        if (phase === "up" && roomAnchor.current) {
          const from = roomAnchor.current;
          roomAnchor.current = null;
          apply((prev) =>
            drawBuilding(prev, current.id, roomShape, from.x, from.y, x, y),
          );
        }
      }
    },
    [apply, current, tool, roomShape],
  );

  const addManual = useCallback(() => {
    if (!current) return;
    const name = newTokenName.trim();
    if (!name) {
      toast.error("Введите название фишки");
      return;
    }
    // Вид выбирает мастер. Раньше вручную ставился только противник, и
    // поставить игрока, у которого нет ни записи в группе, ни строки в бою,
    // было нечем — а это обычный случай: гость за столом или чужой персонаж.
    apply((prev) =>
      addToken(prev, current.id, {
        name,
        kind: newTokenKind,
        ...freeSpot(current, current.tokens.length),
      }),
    );
    setNewTokenName("");
  }, [apply, current, newTokenKind, newTokenName]);

  /**
   * Противник из бестиария.
   *
   * Ставится сразу со своим: имя, уровень, хиты и портрет. Раньше противника
   * заводили полем «Название фишки» — получался кружок с буквой без хитов, а
   * статблок мастер держал в другой вкладке.
   */
  const addCreature = (creature: (typeof BESTIARY_CREATURES)[number]) => {
    if (!current) return;
    // Одинаковых существ в бою бывает трое: нумеруем, иначе на карте два
    // «Гоблина-воина» и непонятно, кого только что ударили.
    const same = current.tokens.filter(
      (t) => t.name === creature.name || t.name.startsWith(`${creature.name} `),
    ).length;
    const name = same > 0 ? `${creature.name} ${same + 1}` : creature.name;
    // Клетка из меню правой кнопки, если противника звали в конкретное место;
    // иначе — первое свободное поле у края.
    const spot = dropSpot ?? freeSpot(current, current.tokens.length);
    apply((prev) =>
      addToken(prev, current.id, {
        name,
        kind: "foe",
        art: artForCreature(creature.id),
        hp: creature.hp,
        hpMax: creature.hp,
        // Этаж фишке ставит сам addToken — тот, что мастер сейчас видит.
        // Уровень существа на фишке не хранится: она про положение и хиты,
        // а статблок лежит в бестиарии.
        ...spot,
      }),
    );
    setDropSpot(null);
    toast.success(
      dropSpot ? `${name} встал на ${dropSpot.x + 1}:${dropSpot.y + 1}` : `${name} на карте`,
    );
  };

  /**
   * Клетка того, чей сейчас ход: от неё считаются расстояния до всех остальных.
   * Без боя расстояния не показываются — в подготовке они только мешают.
   */
  const activeSpot = (() => {
    if (!current || !battle) return null;
    const name = activeCombatantName(battle.state);
    if (!name) return null;
    const token = current.tokens.find((t) => sameName(t.name, name));
    return token ? { x: token.x, y: token.y } : null;
  })();

  /** Что делает выделенная область — по тому, зачем её начали. */
  const runAreaJob = (
    job: "fill" | "outline" | "unwall" | "props" | "fog" | "unfog",
    rect: { a: { x: number; y: number }; b: { x: number; y: number } },
  ) => {
    if (!current) return;
    const cells =
      (Math.abs(rect.a.x - rect.b.x) + 1) * (Math.abs(rect.a.y - rect.b.y) + 1);
    apply((prev) => {
      switch (job) {
        case "fill":
          return fillRect(prev, current.id, rect.a, rect.b, brush);
        case "outline":
          return outlineRect(prev, current.id, rect.a, rect.b, edgeBrush ?? "wall");
        case "unwall":
          return outlineRect(prev, current.id, rect.a, rect.b, null);
        case "props":
          return clearPropsIn(prev, current.id, rect.a, rect.b);
        case "fog":
          return fogRect(prev, current.id, rect.a, rect.b, true);
        case "unfog":
          return fogRect(prev, current.id, rect.a, rect.b, false);
      }
    });
    const what: Record<typeof job, string> = {
      fill: `Залито клеток: ${cells}`,
      outline: "Стены по контуру поставлены",
      unwall: "Стены по контуру сняты",
      props: "Предметы в области убраны",
      fog: `Скрыто клеток: ${cells}`,
      unfog: `Открыто клеток: ${cells}`,
    };
    toast.success(what[job]);
  };

  /**
   * Область начинают из меню: сначала выбирают, что с ней сделать, а потом
   * тянут рамку. Обратный порядок («выдели, потом реши») требовал бы держать
   * выделение живым между действиями — а мастеру нужно ровно одно действие.
   */
  const startArea = (
    job: "fill" | "outline" | "unwall" | "props" | "fog" | "unfog",
    at: { x: number; y: number },
  ) => {
    setAreaJob(job);
    setArea({ a: at, b: at });
    setMenu(null);
    toast.info("Протяните рамку по полю и отпустите");
  };

  useEffect(() => {
    const measure = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /** Escape закрывает меню и снимает начатую область; нажатие мимо — только меню. */
  useEffect(() => {
    if (!menu && !areaJob) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenu(null);
      setArea(null);
      setAreaJob(null);
    };
    const onDown = () => setMenu(null);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [menu, areaJob]);

  if (!ready) {
    return <GmLoading>Загружаю группу…</GmLoading>;
  }

  if (!campaign) {
    return <GmNoCampaign>Карты хранятся внутри кампании. Создайте кампанию или выберите активную.</GmNoCampaign>;
  }

  const selected = current?.tokens.find((t) => t.id === selectedId) ?? null;

  return (
    <GmScreen width="full">
      {/*
        Экран во всю высоту окна, а не в высоту содержимого.
        3.5rem — верхняя полоса оболочки, ещё 3.5rem — поля `screen-pad`.
        Ниже широкого экрана правило снимается: на телефоне колонки всё равно
        идут одна под другой, и прокрутка там нормальна.
      */}
      <div className="flex flex-col lg:h-[calc(100dvh-7rem)] lg:overflow-hidden">
      <ScreenHeader
        icon={MapIcon}
        title="Карты"
        subtitle={`«${campaign.name}» · клетка ${current?.cellFeet ?? 5} футов`}
        actions={
          <Button size="sm" onClick={() => makeMap()}>
            <Plus className="mr-1.5 h-4 w-4" />
            Пустая карта
          </Button>
        }
      />

      {/*
       * Одиннадцать заготовок нужны один раз — когда карт ещё нет. Дальше это
       * сотня пикселей чужой высоты над каждой картой: на планшете шапка,
       * заготовки и полоса карт занимали треть экрана, и само поле начиналось
       * за нижним краем. Поэтому при готовых картах ряд свёрнут за кнопку.
       */}
      <section className="mb-3 shrink-0">
        {mine.length > 0 && (
          <button
            type="button"
            onClick={() => setPresetsOpen((v) => !v)}
            aria-expanded={presetsOpen}
            className="tap-mini mb-2 inline-flex items-center gap-1.5 t-caption font-medium text-muted-foreground transition-colors hover:text-accent"
          >
            <Plus className="h-3.5 w-3.5" />
            Новая карта по заготовке
            {presetsOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
        {mine.length === 0 && (
          <div className="mb-1.5 t-caption font-semibold uppercase tracking-wide text-muted-foreground">
            Новая карта по заготовке
          </div>
        )}
        {(presetsOpen || mine.length === 0) && (
          <div className="flex flex-wrap gap-2" data-testid="map-presets">
            {MAP_PRESETS.filter((p) => p.key !== "empty").map((preset) => (
              <Button
                key={preset.key}
                size="sm"
                variant="outline"
                title={preset.hint}
                aria-label={`Создать карту: ${preset.label}`}
                onClick={() => makeMap(preset.key)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        )}
      </section>

      {mine.length > 0 && (
        <div className="mb-3 flex shrink-0 flex-wrap gap-2" data-testid="map-list">
          {mine.map((m) => (
            <Button
              key={m.id}
              size="sm"
              variant={current?.id === m.id ? "default" : "outline"}
              aria-label={`Открыть карту: ${m.name}`}
              onClick={() => apply((prev) => setCurrentMap(prev, m.id))}
            >
              {m.name}
              <span className="ml-1.5 t-caption opacity-70">
                {m.tokens.length}
              </span>
            </Button>
          ))}
        </div>
      )}

      {!current ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <MapIcon className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" />
          <p className="t-body text-muted-foreground">
            Карт пока нет. Создайте первую — получится поле с сеткой, на которое
            можно расставить участников боя.
          </p>
        </div>
      ) : (
        <div className="grid min-h-0 gap-3 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_21rem]">
          {/*
            Полоса инструментов над полем. Инструмент, масштаб и этаж нужны
            постоянно и не должны зависеть от того, какая вкладка открыта
            справа: раньше они лежали в двух разных блоках столбца, и до
            масштаба приходилось крутить.
          */}
          <div className="flex min-h-0 flex-col gap-2">
            <div
              className="flex flex-wrap items-center gap-1.5 rounded-xl border p-2"
              data-testid="map-toolbar"
            >
              {(
                [
                  ["move", MousePointer2, "двигать фишки и открывать двери"],
                  ["paint", Brush, "рисовать местность"],
                  ["props", Package, "ставить предметы"],
                  ["room", Home, "поставить здание"],
                  ["fog", Cloud, "накрыть туманом"],
                  ["unfog", CloudOff, "снять туман"],
                  ["reveal", Lightbulb, "осмотреть отсюда"],
                ] as const
              ).map(([value, Icon, hint]) => (
                <Button
                  key={value}
                  size="sm"
                  variant={tool === value ? "default" : "outline"}
                  aria-label={`Режим: ${hint}`}
                  title={hint}
                  onClick={() => {
                    setTool(value);
                    // Взялся за кисть — справа нужны кисти, а не то, что там
                    // было открыто. Взялся за фишки — список фишек.
                    if (value === "paint" || value === "props" || value === "room") {
                      setPanel("brush");
                    }
                    if (value === "move") setPanel("tokens");
                  }}
                  className="h-8 px-2 t-caption"
                >
                  <Icon className="mr-1 h-3.5 w-3.5" />
                  {TOOL_LABEL[value]}
                </Button>
              ))}

              <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

              <Button
                size="sm"
                variant="outline"
                className="h-8 w-8 p-0"
                aria-label="Уменьшить"
                onClick={() =>
                  setZoom((z) => Math.max(0.4, Math.round((z - 0.2) * 10) / 10))
                }
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span
                className="min-w-12 text-center t-caption tabular-nums"
                data-testid="map-zoom"
              >
                {Math.round(zoom * 100)}%
              </span>
              <Button
                size="sm"
                variant="outline"
                className="h-8 w-8 p-0"
                aria-label="Увеличить"
                onClick={() =>
                  setZoom((z) => Math.min(2.4, Math.round((z + 0.2) * 10) / 10))
                }
              >
                <ZoomIn className="h-4 w-4" />
              </Button>

              {levelCount(current) > 1 && (
                <>
                  <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
                  <select
                    aria-label="Этаж"
                    value={current.level}
                    onChange={(e) =>
                      apply((prev) =>
                        setLevel(prev, current.id, Number(e.target.value)),
                      )
                    }
                    className="h-8 rounded-lg border border-border-strong bg-background px-2 t-caption"
                  >
                    {current.levels.map((floor, index) => (
                      <option key={index} value={index}>
                        {floor.name}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>

            {areaJob && (
              <div
                className="flex shrink-0 items-center justify-between gap-2 rounded-xl border border-primary/60 bg-primary/10 px-3 py-1.5"
                data-testid="area-banner"
              >
                <span className="t-caption">
                  {AREA_JOB_LABEL[areaJob]}: протяните рамку по полю
                </span>
                <button
                  type="button"
                  className="tap-mini t-caption font-medium text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setArea(null);
                    setAreaJob(null);
                  }}
                >
                  Отмена
                </button>
              </div>
            )}

            <MapCanvas
            map={current}
            zoom={zoom}
            tool={tool}
            activeName={battle ? activeCombatantName(battle.state) : null}
            conditions={battle ? conditionsByName(battle.state.order) : undefined}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onMove={(tokenId, x, y) =>
              apply((prev) => moveToken(prev, current.id, tokenId, x, y))
            }
            onPaint={(x, y, fx, fy) =>
              apply((prev) => {
                if (!edgeBrush) return paintCell(prev, current.id, x, y, brush);
                // Повторное нажатие по той же границе снимает стену: отдельная
                // кнопка «ластик» для этого не нужна.
                const edge = nearestEdge(x, y, fx, fy);
                const has = wallAt(current, edge.x, edge.y, edge.side);
                return setWall(
                  prev,
                  current.id,
                  edge.x,
                  edge.y,
                  edge.side,
                  has === edgeBrush ? null : edgeBrush,
                );
              })
            }
            onProp={(x, y) =>
              apply((prev) =>
                // Нажатие по занятой клетке убирает предмет, по пустой — ставит
                // выбранный. Отдельной кнопки «ластик» так не нужно.
                propAt(current, x, y)
                  ? removeProp(prev, current.id, x, y)
                  : addProp(prev, current.id, prop, x, y),
              )
            }
            onDoor={(x, y, side) =>
              apply((prev) => toggleWallDoor(prev, current.id, x, y, side))
            }
            onCell={handleCell}
            onContext={(at, token) => {
              setMenu({ ...at, token });
              if (token) setSelectedId(token.id);
            }}
            area={area}
            onArea={(rect, done) => {
              setArea(rect);
              if (done && rect && areaJob) {
                runAreaJob(areaJob, rect);
                setArea(null);
                setAreaJob(null);
              }
            }}
            measureFrom={activeSpot}
            />
          </div>

          <aside className="flex min-h-0 flex-col gap-2">
            <div
              className="flex shrink-0 gap-1 rounded-xl border p-1"
              role="tablist"
              data-testid="map-panel-tabs"
            >
              {(Object.keys(PANEL_LABEL) as PanelTab[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={panel === id}
                  onClick={() => setPanel(id)}
                  className={`tap-mini flex-1 rounded-lg px-2 py-1.5 t-caption font-medium transition-colors ${
                    panel === id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {PANEL_LABEL[id]}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5 lg:pb-1">
            {panel === "brush" && (
              <>
            <section className="rounded-xl border p-3">
              <div className="mb-2 t-body font-semibold">Чем рисовать</div>
              <p className="mb-2 t-caption text-muted-foreground">
                {tool === "room"
                  ? "Протяните прямоугольник — в него впишется здание выбранной формы: стены по контуру, дверь снизу, лестница внутри. Вторая часть вплотную к первой становится крылом: в общей стене появится проём, а крыльцо и лестница останутся одни."
                  : tool === "props"
                  ? "Нажмите по клетке, чтобы поставить предмет. Нажатие по занятой клетке убирает то, что там стоит."
                  : tool === "paint" && edgeBrush
                  ? "Стены встают на границы клеток и места не занимают: комната три на три — это девять клеток, где можно стоять. Целься ближе к той границе, где нужна стена; повторное нажатие снимает её."
                  : tool === "reveal"
                    ? "Нажмите внутри комнаты — туман сойдёт до стен и закрытых дверей, а сквозь окна и открытые двери свет пройдёт дальше."
                    : tool === "move"
                      ? "Нажатие по двери открывает и закрывает её, по лестнице — переводит на другой этаж."
                      : "Ведите с зажатой кнопкой, чтобы закрасить полосой."}
              </p>

              {tool === "room" && (
                <div className="mb-2" data-testid="room-shapes">
                  <div className="flex flex-wrap gap-1.5">
                    {BUILD_SHAPE_ORDER.map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-label={`Форма здания: ${BUILD_SHAPE_LABEL[value]}`}
                        onClick={() => setRoomShape(value)}
                        className={`rounded-md border px-2 py-1 t-caption ${
                          roomShape === value ? "border-primary ring-1 ring-primary" : ""
                        }`}
                      >
                        {BUILD_SHAPE_LABEL[value]}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1 t-caption text-muted-foreground">
                    {BUILD_SHAPE_HINT[roomShape]}
                  </p>
                </div>
              )}

              {tool === "props" && (
                <div className="flex flex-wrap gap-1.5" data-testid="prop-brushes">
                  {PROP_ORDER.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      aria-label={`Предмет: ${PROP_LABEL[kind]}`}
                      onClick={() => setProp(kind)}
                      className={`flex items-center gap-1.5 rounded-md border px-2 py-1 t-caption ${
                        prop === kind ? "border-primary ring-1 ring-primary" : ""
                      }`}
                    >
                      <PropSwatch kind={kind} size={18} className="rounded-sm border border-black/20" />
                      {PROP_LABEL[kind]}
                    </button>
                  ))}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 t-caption"
                    onClick={() => apply((prev) => clearProps(prev, current.id))}
                  >
                    Убрать все
                  </Button>
                </div>
              )}

              {tool !== "props" && (
                <div className="mb-2 flex flex-wrap gap-1.5" data-testid="wall-brushes">
                  {WALL_ORDER.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      aria-label={`Стена: ${WALL_LABEL[kind]}`}
                      title={WALL_NOTE[kind]}
                      onClick={() => {
                        setEdgeBrush(kind);
                        setTool("paint");
                      }}
                      className={`rounded-md border px-2 py-1 t-caption ${
                        edgeBrush === kind ? "border-primary ring-1 ring-primary" : ""
                      }`}
                    >
                      {WALL_LABEL[kind]}
                    </button>
                  ))}
                </div>
              )}

              <div
                className={`flex flex-wrap gap-1.5 ${tool === "props" ? "hidden" : ""}`}
                data-testid="terrain-brushes"
              >
                {TERRAIN_ORDER.map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-label={`Кисть: ${TERRAIN[type].label}`}
                    title={TERRAIN[type].note ?? TERRAIN[type].label}
                    onClick={() => {
                      setBrush(type);
                      setEdgeBrush(null);
                      setTool("paint");
                    }}
                    className={`flex items-center gap-1.5 rounded-md border px-2 py-1 t-caption ${
                      brush === type ? "border-primary ring-1 ring-primary" : ""
                    }`}
                  >
                    <TerrainSwatch
                      type={type}
                      size={18}
                      className="rounded-sm border border-black/20"
                    />
                    {TERRAIN[type].label}
                  </button>
                ))}
              </div>

              <div className="mt-2 flex gap-2">
                <select
                  aria-label="Общий фон карты"
                  value={activeLevel(current).baseTerrain}
                  onChange={(e) =>
                    apply((prev) =>
                      setBaseTerrain(
                        prev,
                        current.id,
                        e.target.value as Terrain,
                      ),
                    )
                  }
                  className="h-8 flex-1 rounded-md border border-input bg-background px-2 t-caption"
                >
                  {TERRAIN_ORDER.map((type) => (
                    <option key={type} value={type}>
                      Фон: {TERRAIN[type].label}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Стереть местность"
                  onClick={() =>
                    apply((prev) => clearTerrain(prev, current.id))
                  }
                >
                  <Eraser className="h-4 w-4" />
                </Button>
              </div>

              <div className="mt-2 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Накрыть туманом всю карту"
                  onClick={() =>
                    apply((prev) => fillFog(prev, current.id, true))
                  }
                  className="h-8 flex-1 t-caption"
                >
                  <Cloud className="mr-1.5 h-4 w-4" />
                  Скрыть всё
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Снять туман со всей карты"
                  onClick={() =>
                    apply((prev) => fillFog(prev, current.id, false))
                  }
                  className="h-8 flex-1 t-caption"
                >
                  <CloudOff className="mr-1.5 h-4 w-4" />
                  Открыть всё
                </Button>
              </div>
              <p
                className="mt-1 t-caption text-muted-foreground"
                data-testid="fog-count"
              >
                Под туманом клеток: {fogCount(current)}
              </p>

              <div className="mt-2">
                <div className="flex gap-1.5">
                  <select
                    aria-label="Заготовка местности"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setLastPreset(e.target.value);
                        apply((prev) =>
                          applyPreset(prev, current.id, e.target.value),
                        );
                      }
                    }}
                    className="h-8 w-full rounded-md border border-input bg-background px-2 t-caption"
                  >
                    <option value="">Перестелить местность…</option>
                    {MAP_PRESETS.map((preset) => (
                      <option key={preset.key} value={preset.key}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0"
                    disabled={!lastPreset}
                    title="Та же заготовка, новая планировка"
                    aria-label="Ещё вариант местности"
                    onClick={() =>
                      apply((prev) => applyPreset(prev, current.id, lastPreset))
                    }
                  >
                    <Dices className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </section>
              </>
            )}

            {panel === "tokens" && (
              <>
            {/*
              Противник из бестиария — первым делом.
              Раньше единственным способом поставить противника было поле
              «Название фишки» в самом низу колонки: получался кружок с буквой
              без хитов и без лица, а найти его было нельзя.
            */}
            <section className="rounded-xl border p-3" data-testid="foe-picker">
              <div className="mb-2 t-body font-semibold">Противник на карту</div>
              <Input
                aria-label="Поиск существа"
                placeholder="Найти существо: гоблин, тролль…"
                value={foeQuery}
                onChange={(e) => setFoeQuery(e.target.value)}
              />
              <div className="mt-2 max-h-64 space-y-1 overflow-y-auto">
                {BESTIARY_CREATURES.filter((c) => {
                  const q = foeQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    c.name.toLowerCase().includes(q) ||
                    c.traits.some((t) => t.toLowerCase().includes(q))
                  );
                })
                  .slice(0, 60)
                  .map((creature) => {
                    const art = artForCreature(creature.id);
                    return (
                      <button
                        key={creature.id}
                        type="button"
                        aria-label={`Поставить на карту: ${creature.name}`}
                        onClick={() => addCreature(creature)}
                        className="tap-mini flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors hover:border-primary"
                      >
                        <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
                          {art ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={tokenArtUrl(art)}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate t-caption font-medium">
                            {creature.name}
                          </span>
                          <span className="block t-caption text-muted-foreground">
                            ур. {creature.level}
                            {creature.hp ? ` · ${creature.hp} хитов` : ""}
                          </span>
                        </span>
                        <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      </button>
                    );
                  })}
              </div>
            </section>

            <section className="rounded-xl border p-3">
              <div className="mb-2 t-body font-semibold">Ещё фишки</div>
              <div className="flex flex-col gap-2">
                <Button size="sm" onClick={addFromBattle}>
                  <Crosshair className="mr-1.5 h-4 w-4" />
                  Из текущего боя
                </Button>
                <Button size="sm" variant="outline" onClick={addParty}>
                  <Users className="mr-1.5 h-4 w-4" />
                  Состав группы
                </Button>
                {link.linked > 0 && (
                  <p
                    className="t-caption text-muted-foreground"
                    data-testid="map-link"
                  >
                    Связано с боем фишек: {link.linked}. Хиты ходят в обе
                    стороны: побили на карте — видно в трекере, и наоборот.
                  </p>
                )}
                <div className="flex gap-2">
                  <Input
                    aria-label="Название фишки"
                    placeholder="Своя фишка: Ловушка, Бочка…"
                    value={newTokenName}
                    onChange={(e) => setNewTokenName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addManual();
                    }}
                  />
                  <select
                    aria-label="Вид новой фишки"
                    value={newTokenKind}
                    onChange={(e) =>
                      setNewTokenKind(e.target.value as TokenKind)
                    }
                    className="rounded-lg border border-border-strong bg-background px-2 t-caption"
                  >
                    {(
                      ["player", "ally", "foe", "hazard", "marker"] as const
                    ).map((kind) => (
                      <option key={kind} value={kind}>
                        {TOKEN_KIND_LABEL[kind]}
                      </option>
                    ))}
                  </select>
                  <Button size="sm" variant="outline" onClick={addManual}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {current.tokens.length > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    aria-label="Убрать все фишки"
                    onClick={() =>
                      apply((prev) => clearTokens(prev, current.id))
                    }
                  >
                    <Eraser className="mr-1.5 h-4 w-4" />
                    Убрать все
                  </Button>
                )}
              </div>
            </section>

            {selected && (
              <TokenPanel
                map={current}
                token={selected}
                linked={
                  !!selected.combatantId &&
                  !!battle?.state.order.some(
                    (c) => c.id === selected.combatantId,
                  )
                }
                onDamage={(amount) =>
                  applyTokens((prev) =>
                    damageToken(prev, current.id, selected.id, amount),
                  )
                }
                onPatch={(patch) =>
                  applyTokens((prev) =>
                    updateToken(prev, current.id, selected.id, patch),
                  )
                }
                onRemove={() => {
                  apply((prev) => removeToken(prev, current.id, selected.id));
                  setSelectedId(null);
                }}
              />
            )}
              </>
            )}

            {panel === "map" && (
              <>
            <section className="rounded-xl border p-3" data-testid="level-switch">
              <div className="mb-2 flex items-center justify-between">
                <span className="t-body font-semibold">Этажи</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 t-caption"
                  aria-label="Добавить этаж"
                  disabled={levelCount(current) >= 12}
                  onClick={() => apply((prev) => addLevel(prev, current.id))}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Добавить
                </Button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {current.levels.map((floor, index) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Этаж: ${floor.name}`}
                    onClick={() => apply((prev) => setLevel(prev, current.id, index))}
                    onDoubleClick={() => {
                      const name = window.prompt("Название этажа", floor.name);
                      if (name) apply((prev) => renameLevel(prev, current.id, index, name));
                    }}
                    className={`rounded-md border px-2 py-1 t-caption ${
                      current.level === index ? "border-primary ring-1 ring-primary" : ""
                    }`}
                  >
                    {floor.name}
                  </button>
                ))}
              </div>

              <p className="mt-2 t-caption text-muted-foreground">
                Этаж ниже просвечивает бледной подложкой — по ней удобно ставить
                лестницы и стены одна над другой. Двойное нажатие переименовывает
                этаж.
              </p>

              {levelCount(current) > 1 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2 h-7 px-2 t-caption"
                  onClick={() => {
                    if (window.confirm(`Убрать «${activeLevel(current).name}» со всем, что на нём?`)) {
                      apply((prev) => removeLevel(prev, current.id, current.level));
                    }
                  }}
                >
                  Убрать этаж
                </Button>
              )}
            </section>

            <section className="rounded-xl border p-3">
              <div className="mb-2 t-body font-semibold">Об этой карте</div>
              <div className="space-y-1.5">
                <Label htmlFor="map-name">Название</Label>
                <Input
                  id="map-name"
                  aria-label="Название карты"
                  value={current.name}
                  onChange={(e) =>
                    apply((prev) => renameMap(prev, current.id, e.target.value))
                  }
                />
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="map-cols">Ширина</Label>
                  <Input
                    id="map-cols"
                    type="number"
                    min={MIN_COLS}
                    max={MAX_COLS}
                    aria-label="Ширина поля"
                    value={current.cols}
                    onChange={(e) =>
                      apply((prev) =>
                        resizeMap(
                          prev,
                          current.id,
                          parseInt(e.target.value) || current.cols,
                          current.rows,
                        ),
                      )
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="map-rows">Высота</Label>
                  <Input
                    id="map-rows"
                    type="number"
                    min={MIN_ROWS}
                    max={MAX_ROWS}
                    aria-label="Высота поля"
                    value={current.rows}
                    onChange={(e) =>
                      apply((prev) =>
                        resizeMap(
                          prev,
                          current.id,
                          current.cols,
                          parseInt(e.target.value) || current.rows,
                        ),
                      )
                    }
                  />
                </div>
              </div>

              <Button
                size="sm"
                variant="outline"
                className="mt-3 w-full text-destructive"
                aria-label={`Удалить карту: ${current.name}`}
                onClick={() => apply((prev) => removeMap(prev, current.id))}
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                Удалить карту
              </Button>
            </section>

            <BackgroundPanel
              map={current}
              onSet={(bg) =>
                apply((prev) => setBackground(prev, current.id, bg))
              }
              onPatch={(patch) =>
                apply((prev) => updateBackground(prev, current.id, patch))
              }
            />
              </>
            )}

            {/*
              Стол остаётся в дереве, даже когда открыта другая вкладка: выкладка
              для игроков живёт внутри панели, и стоило ей размонтироваться —
              правки мастера переставали уезжать на стол сами. Поэтому здесь не
              `panel === "table" &&`, а скрытие через `hidden`.
            */}
            <div hidden={panel !== "table"} className="space-y-3">
            {/* Вместе с картой на стол уезжает и ход боя: очередь, раунд,
                состояния. Хиты противников по дороге превращаются в ступень —
                точные числа остаются у мастера. */}
            <GmTablePanel
              map={current}
              title={campaign?.name}
              area={publishedArea ?? undefined}
              onPlayerMove={playerMove}
              battle={
                battle
                  ? playerBattle(
                      battle.state.title,
                      battle.state.round,
                      battle.state.turnIndex,
                      battle.state.order,
                    )
                  : undefined
              }
            />

            <section className="rounded-xl border p-3" data-testid="export-panel">
              <div className="mb-2 t-body font-semibold">Картинкой</div>
              <div className="flex flex-col gap-2">
                <Button
                  size="sm"
                  aria-label="Скачать карту для игроков"
                  onClick={() => exportPng("players")}
                >
                  <ImageDown className="mr-1.5 h-4 w-4" />
                  {EXPORT_MODE_LABEL.players}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Скачать карту для себя"
                  onClick={() => exportPng("gm")}
                >
                  <ImageDown className="mr-1.5 h-4 w-4" />
                  {EXPORT_MODE_LABEL.gm}
                </Button>
              </div>
              <p
                className="mt-1 t-caption text-muted-foreground"
                data-testid="export-hint"
              >
                {hiddenTokens > 0
                  ? `В раздатку не попадут фишки под туманом: ${hiddenTokens}. `
                  : ""}
                В раздатке туман глухой, в снимке для себя — просвечивает.
              </p>
            </section>
            </div>
            </div>
          </aside>
        </div>
      )}

      {/*
        Меню правой кнопки.

        До него каждое действие с картой лежало в правой колонке: чтобы убрать
        одну бочку, надо было выбрать инструмент «Предметы», найти клетку и не
        промахнуться. Меню открывается там, где курсор уже стоит, и знает, по
        чему нажали — по пустой клетке, по предмету или по фишке. Работа с
        областью отсюда же: залить комнату, обвести её стенами, накрыть туманом.
      */}
      {menu && current && (
        <div
          data-testid="map-menu"
          role="menu"
          onPointerDown={(event) => event.stopPropagation()}
          onContextMenu={(event) => event.preventDefault()}
          style={{
            left: Math.max(8, Math.min(menu.clientX, viewport.w - 248)),
            top: Math.max(8, Math.min(menu.clientY, viewport.h - 420)),
          }}
          className="fixed z-50 w-60 rounded-xl border border-border-strong bg-background p-1 shadow-lg"
        >
          <div className="px-2 pb-1 pt-1.5">
            <div className="t-caption font-semibold">
              {menu.token
                ? menu.token.name
                : TERRAIN[terrainAt(current, menu.x, menu.y)].label}
            </div>
            <div className="t-caption text-muted-foreground">
              клетка {menu.x + 1}:{menu.y + 1}
              {propAt(current, menu.x, menu.y)
                ? ` · ${PROP_LABEL[propAt(current, menu.x, menu.y)!.kind]}`
                : ""}
            </div>
            {/*
              Расстояние от того, чей сейчас ход. Вне боя его не показываем:
              мерить не от кого, а строка бы висела всегда.
            */}
            {activeSpot && (
              <div className="t-caption text-accent" data-testid="map-menu-range">
                {distanceFeet(current, activeSpot, { x: menu.x, y: menu.y })} футов
                от активного
                {lineOfSight(current, activeSpot, { x: menu.x, y: menu.y })
                  ? ""
                  : " · вид перекрыт"}
              </div>
            )}
          </div>

          <div className="my-1 h-px bg-border" />

          {menu.token && (
            <>
              <MenuItem
                onClick={() => {
                  setSelectedId(menu.token!.id);
                  setPanel("tokens");
                  setMenu(null);
                }}
              >
                Настроить фишку
              </MenuItem>
              <MenuItem
                onClick={() => {
                  apply((prev) =>
                    revealFrom(prev, current.id, menu.token!.x, menu.token!.y),
                  );
                  setMenu(null);
                  toast.success("Видно отсюда — туман снят");
                }}
              >
                Что она видит
              </MenuItem>
              <MenuItem
                onClick={() => {
                  applyTokens((prev) =>
                    removeToken(prev, current.id, menu.token!.id),
                  );
                  if (selectedId === menu.token!.id) setSelectedId(null);
                  setMenu(null);
                  toast.success(`${menu.token!.name} убран с карты`);
                }}
              >
                Убрать с карты
              </MenuItem>
              <div className="my-1 h-px bg-border" />
            </>
          )}

          <MenuItem
            onClick={() => {
              setDropSpot({ x: menu.x, y: menu.y });
              setPanel("tokens");
              setMenu(null);
              toast.info("Выберите существо — оно встанет сюда");
            }}
          >
            Поставить сюда противника
          </MenuItem>
          {propAt(current, menu.x, menu.y) ? (
            <MenuItem
              onClick={() => {
                apply((prev) => removeProp(prev, current.id, menu.x, menu.y));
                setMenu(null);
              }}
            >
              Убрать предмет
            </MenuItem>
          ) : (
            <MenuItem
              onClick={() => {
                apply((prev) => addProp(prev, current.id, prop, menu.x, menu.y));
                setMenu(null);
              }}
            >
              Поставить: {PROP_LABEL[prop]}
            </MenuItem>
          )}
          <MenuItem
            onClick={() => {
              apply((prev) => revealFrom(prev, current.id, menu.x, menu.y));
              setMenu(null);
              toast.success("Видно отсюда — туман снят");
            }}
          >
            Осмотреть отсюда
          </MenuItem>

          <div className="my-1 h-px bg-border" />
          <div className="px-2 py-1 t-caption uppercase tracking-wide text-muted-foreground">
            Область
          </div>
          <MenuItem onClick={() => startArea("fill", { x: menu.x, y: menu.y })}>
            Залить: {TERRAIN[brush].label}
          </MenuItem>
          <MenuItem onClick={() => startArea("outline", { x: menu.x, y: menu.y })}>
            Обвести: {WALL_LABEL[edgeBrush ?? "wall"]}
          </MenuItem>
          <MenuItem onClick={() => startArea("unwall", { x: menu.x, y: menu.y })}>
            Снять стены по контуру
          </MenuItem>
          <MenuItem onClick={() => startArea("props", { x: menu.x, y: menu.y })}>
            Убрать предметы
          </MenuItem>
          <MenuItem onClick={() => startArea("fog", { x: menu.x, y: menu.y })}>
            Скрыть туманом
          </MenuItem>
          <MenuItem onClick={() => startArea("unfog", { x: menu.x, y: menu.y })}>
            Открыть из-под тумана
          </MenuItem>
        </div>
      )}
      </div>
    </GmScreen>
  );
}

/** Строка меню правой кнопки: одна и та же высота, один и тот же отклик. */
function MenuItem({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="tap-mini block w-full rounded-lg px-2 py-1.5 text-left t-caption transition-colors hover:bg-muted"
    >
      {children}
    </button>
  );
}

interface DragState {
  tokenId: string;
  x: number;
  y: number;
}

/** Поле с сеткой: перетаскивание фишек и панорама холста. */
function MapCanvas({
  map,
  zoom,
  tool,
  activeName,
  conditions,
  selectedId,
  onSelect,
  onMove,
  onPaint,
  onProp,
  onDoor,
  onCell,
  onContext,
  area,
  onArea,
  measureFrom,
}: {
  map: BattleMap;
  zoom: number;
  tool: MapTool;
  /** Имя того, чей сейчас ход: его фишка получает кольцо. */
  activeName?: string | null;
  /** Состояния по именам участников — значками на фишках. */
  conditions?: Record<string, string[]>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onMove: (tokenId: string, x: number, y: number) => void;
  onPaint: (x: number, y: number, fx: number, fy: number) => void;
  onProp: (x: number, y: number) => void;
  onDoor: (x: number, y: number, side: WallSide) => void;
  onCell: (x: number, y: number, phase: "down" | "drag" | "up") => void;
  /** Правая кнопка: меню по клетке или по фишке под курсором. */
  onContext: (
    at: { x: number; y: number; clientX: number; clientY: number },
    token: MapToken | null,
  ) => void;
  /** Выделение области: пока идёт, поле работает как рамка, а не как кисть. */
  area: { a: { x: number; y: number }; b: { x: number; y: number } } | null;
  onArea: (
    rect: { a: { x: number; y: number }; b: { x: number; y: number } } | null,
    done: boolean,
  ) => void;
  /** Откуда мерить расстояние: клетка активной в бою фишки. */
  measureFrom?: { x: number; y: number } | null;
}) {
  // Перетаскивание держим в локальном состоянии: в хранилище уходит только
  // конечная клетка, иначе на каждый пиксель шёл бы новый снимок карты.
  //
  // Источник истины по ходу перетаскивания — ref: он меняется сразу, тогда как
  // состояние React обновляется отложенно. Если несколько событий указателя
  // придут одним тактом, ref всё равно даст верную клетку, а состояние нужно
  // только для перерисовки.
  const dragRef = useRef<DragState | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const originRef = useRef<{
    px: number;
    py: number;
    x: number;
    y: number;
  } | null>(null);

  const setDragBoth = useCallback((next: DragState | null) => {
    dragRef.current = next;
    setDrag(next);
  }, []);

  const step = CELL * zoom;

  const startDrag = useCallback(
    (event: ReactPointerEvent<SVGGElement>, token: MapToken) => {
      event.preventDefault();
      event.stopPropagation();
      // Захват указателя удерживает перетаскивание, даже если курсор ушёл за
      // край фишки. Не во всех окружениях он доступен — тогда просто тащим без
      // него, а не роняем перетаскивание целиком.
      try {
        (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
      } catch {
        /* указатель недоступен для захвата — не страшно */
      }
      originRef.current = {
        px: event.clientX,
        py: event.clientY,
        x: token.x,
        y: token.y,
      };
      setDragBoth({ tokenId: token.id, x: token.x, y: token.y });
      onSelect(token.id);
    },
    [onSelect, setDragBoth],
  );

  const onDragMove = useCallback(
    (event: ReactPointerEvent<SVGGElement>) => {
      const origin = originRef.current;
      const active = dragRef.current;
      if (!active || !origin) return;
      const token = map.tokens.find((t) => t.id === active.tokenId);
      if (!token) return;
      const dx = (event.clientX - origin.px) / step;
      const dy = (event.clientY - origin.py) / step;
      const spot = clampToken(map, origin.x + dx, origin.y + dy, token.size);
      if (spot.x !== active.x || spot.y !== active.y) {
        setDragBoth({ tokenId: active.tokenId, ...spot });
      }
    },
    [map, step, setDragBoth],
  );

  const endDrag = useCallback(() => {
    const finished = dragRef.current;
    originRef.current = null;
    setDragBoth(null);
    if (finished) onMove(finished.tokenId, finished.x, finished.y);
  }, [onMove, setDragBoth]);

  const width = map.cols * CELL;
  const height = map.rows * CELL;

  const lines = [];
  for (let c = 0; c <= map.cols; c++) {
    lines.push(
      <line
        key={`v${c}`}
        x1={c * CELL}
        y1={0}
        x2={c * CELL}
        y2={height}
        stroke="currentColor"
        strokeWidth={c % 5 === 0 ? 1.4 : 0.6}
        opacity={c % 5 === 0 ? 0.45 : 0.22}
      />,
    );
  }
  for (let r = 0; r <= map.rows; r++) {
    lines.push(
      <line
        key={`h${r}`}
        x1={0}
        y1={r * CELL}
        x2={width}
        y2={r * CELL}
        stroke="currentColor"
        strokeWidth={r % 5 === 0 ? 1.4 : 0.6}
        opacity={r % 5 === 0 ? 0.45 : 0.22}
      />,
    );
  }

  // Скрытые клетки собираем один раз за перерисовку.
  const fogCells: { x: number; y: number }[] = [];
  if (activeLevel(map).fog) {
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (isHidden(map, x, y)) fogCells.push({ x, y });
      }
    }
  }

  /** Клетка под курсором — для кисти местности. */
  const cellFromEvent = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = rect.width / width;
    const px = (event.clientX - rect.left) / (CELL * scale);
    const py = (event.clientY - rect.top) / (CELL * scale);
    return {
      x: Math.floor(px),
      y: Math.floor(py),
      // Доли внутри клетки: по ним понятно, к какой границе целился мастер.
      fx: px - Math.floor(px),
      fy: py - Math.floor(py),
    };
  };

  return (
    <div
      className="h-full min-h-0 overflow-auto rounded-xl border bg-muted/30 p-2"
      data-testid="map-canvas"
    >
      {/*
        Местность рисуется на холсте под сеткой, а не прямоугольниками внутри
        SVG: клетка с травой, кладкой или водой состоит из десятка фигур, и на
        поле шестьдесят на шестьдесят браузер не выдержал бы столько узлов.
        В SVG остались сетка, фишки и туман — с ними работает мышь.
      */}
      <div
        className="relative"
        style={{ width: width * zoom, height: height * zoom }}
      >
        <MapTerrainCanvas
          map={map}
          cell={CELL}
          zoom={zoom}
          className="absolute left-0 top-0"
        />
      <svg
        width={width * zoom}
        height={height * zoom}
        viewBox={`0 0 ${width} ${height}`}
        className="absolute left-0 top-0 text-muted-foreground select-none"
        style={{
          cursor: area
            ? "crosshair"
            : tool === "move"
              ? "default"
              : "crosshair",
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          const cell = cellFromEvent(
            e as unknown as ReactPointerEvent<SVGSVGElement>,
          );
          const under =
            tokensOnLevel(map).find((t) => {
              const cells = tokenCells(t);
              return (
                cell.x >= t.x &&
                cell.x < t.x + cells &&
                cell.y >= t.y &&
                cell.y < t.y + cells
              );
            }) ?? null;
          onContext(
            { x: cell.x, y: cell.y, clientX: e.clientX, clientY: e.clientY },
            under,
          );
        }}
        onPointerDown={(e) => {
          // Правая кнопка открывает меню и ничего не красит: без этой проверки
          // вызов меню сам ставил угол рамки или мазок кистью.
          if (e.button !== 0) return;
          const cell = cellFromEvent(e);
          // Выделение области: первое нажатие ставит угол, ведение тянет
          // рамку, отпускание закрывает выбор.
          if (area) {
            onArea({ a: { x: cell.x, y: cell.y }, b: { x: cell.x, y: cell.y } }, false);
            return;
          }
          if (tool === "paint") {
            onPaint(cell.x, cell.y, cell.fx, cell.fy);
            return;
          }
          if (tool === "props") {
            onProp(cell.x, cell.y);
            return;
          }
          if (tool !== "move") {
            onCell(cell.x, cell.y, "down");
            return;
          }
          // В режиме фишек нажатие по двери открывает или закрывает её —
          // и по клеточной двери старых карт, и по двери на границе.
          const edge = nearestEdge(cell.x, cell.y, cell.fx, cell.fy);
          const onEdge = wallAt(map, edge.x, edge.y, edge.side);
          if (onEdge === "door" || onEdge === "doorOpen") {
            onDoor(edge.x, edge.y, edge.side);
            return;
          }
          if (isDoor(terrainAt(map, cell.x, cell.y))) {
            onCell(cell.x, cell.y, "down");
            return;
          }
          onSelect(null);
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          const cell = cellFromEvent(e);
          if (area) {
            onArea({ a: area.a, b: { x: cell.x, y: cell.y } }, false);
            return;
          }
          // Зажатая кнопка — рисуем полосой, как обычной кистью.
          if (tool === "paint") {
            onPaint(cell.x, cell.y, cell.fx, cell.fy);
            return;
          }
          if (tool === "fog" || tool === "unfog" || tool === "room") {
            onCell(cell.x, cell.y, "drag");
          }
        }}
        onPointerUp={(e) => {
          if (area) {
            const cell = cellFromEvent(e);
            onArea({ a: area.a, b: { x: cell.x, y: cell.y } }, true);
            return;
          }
          if (tool === "room") {
            const cell = cellFromEvent(e);
            onCell(cell.x, cell.y, "up");
          }
        }}
      >
        {map.background && (
          <image
            href={map.background.url}
            x={map.background.offsetX * CELL}
            y={map.background.offsetY * CELL}
            width={width * map.background.scale}
            height={height * map.background.scale}
            opacity={map.background.opacity}
            preserveAspectRatio="none"
            pointerEvents="none"
          />
        )}
        {lines}

        {tokensOnLevel(map).map((token) => {
          const live = drag && drag.tokenId === token.id ? drag : token;
          const cells = tokenCells(token);
          const size = cells * CELL;
          const selected = token.id === selectedId;
          // Чей ход и что на ком висит — и на мастерской карте тоже: раньше
          // это было видно только на боевом экране.
          const acting = !!activeName && sameName(token.name, activeName);
          const marks = conditions?.[token.name.trim().toLowerCase()] ?? [];
          return (
            <g
              key={token.id}
              data-testid={`token-${token.id}`}
              data-cell={`${live.x},${live.y}`}
              transform={`translate(${live.x * CELL} ${live.y * CELL})`}
              onPointerDown={(e) => {
                // Фишки двигаются только в своём режиме: под кистью и туманом
                // нажатие должно доходить до поля.
                if (tool !== "move") return;
                startDrag(e, token);
              }}
              onPointerMove={onDragMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              style={{ cursor: tool === "move" ? "grab" : "crosshair" }}
            >
              {tokenImageUrl(token) ? (
                <>
                  <clipPath id={`clip-${token.id}`}>
                    <circle cx={size / 2} cy={size / 2} r={size / 2 - 3} />
                  </clipPath>
                  <image
                    href={tokenImageUrl(token)}
                    x={3}
                    y={3}
                    width={size - 6}
                    height={size - 6}
                    clipPath={`url(#clip-${token.id})`}
                    opacity={token.dead ? 0.35 : 1}
                    preserveAspectRatio="xMidYMid slice"
                  />
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={size / 2 - 3}
                    fill="none"
                    stroke={token.color || KIND_FILL[token.kind]}
                    strokeWidth={selected ? 4 : 2.5}
                  />
                </>
              ) : (
                <>
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={size / 2 - 3}
                    fill={token.color || KIND_FILL[token.kind]}
                    opacity={token.dead ? 0.35 : 0.9}
                    stroke={selected ? "currentColor" : "none"}
                    strokeWidth={selected ? 2.5 : 0}
                  />
                  <text
                    x={size / 2}
                    y={size / 2 + (glyphOf(token) ? 6 : 5)}
                    textAnchor="middle"
                    fontSize={
                      glyphOf(token)
                        ? Math.min(26, 18 * cells)
                        : Math.min(20, 13 * cells)
                    }
                    fontWeight="700"
                    fill="#fff"
                    pointerEvents="none"
                  >
                    {glyphOf(token) ?? initial(token.name)}
                  </text>
                </>
              )}
              {typeof token.hp === "number" &&
                typeof token.hpMax === "number" && (
                  <rect
                    x={3}
                    y={size - 7}
                    width={Math.max(
                      0,
                      (size - 6) *
                        Math.min(
                          1,
                          Math.max(0, token.hp / Math.max(1, token.hpMax)),
                        ),
                    )}
                    height={4}
                    rx={2}
                    fill={token.hp > token.hpMax / 2 ? "var(--map-hp-ok)" : "var(--map-hp-low)"}
                    pointerEvents="none"
                  />
                )}
              {acting && !token.dead && <TurnRing size={size} tokenId={token.id} />}
              {/*
                Сколько футов до того, чей сейчас ход. Мастер за столом считает
                это постоянно — «дотянусь ли я до него шагом», — и считал
                клетками пальцем по экрану. Своей фишке подпись не нужна.
              */}
              {measureFrom && !acting && !token.dead && (
                <text
                  x={size / 2}
                  y={size + 11}
                  textAnchor="middle"
                  fontSize={11}
                  fill="var(--map-ruler)"
                  stroke="var(--map-ink-strong)"
                  strokeWidth={2.5}
                  paintOrder="stroke"
                  pointerEvents="none"
                  data-testid={`token-range-${token.id}`}
                >
                  {distanceFeet(map, measureFrom, { x: live.x, y: live.y })} фт
                </text>
              )}
              <ConditionMarks labels={marks} tokenId={token.id} />
            </g>
          );
        })}

        {/* Рамка выделения: пока её тянут, видно, что именно будет залито. */}
        {area && (
          <rect
            x={Math.min(area.a.x, area.b.x) * CELL}
            y={Math.min(area.a.y, area.b.y) * CELL}
            width={(Math.abs(area.a.x - area.b.x) + 1) * CELL}
            height={(Math.abs(area.a.y - area.b.y) + 1) * CELL}
            fill="var(--map-ring)"
            fillOpacity={0.18}
            stroke="var(--map-ring)"
            strokeWidth={2}
            strokeDasharray="6 4"
            pointerEvents="none"
            data-testid="area-rect"
          />
        )}

        {/* Туман поверх всего: скрытые клетки закрывают и местность, и фишки. */}
        {activeLevel(map).fog &&
          fogCells.map(({ x, y }) => (
            <rect
              key={`fog-${x}-${y}`}
              data-testid={`fog-${x}-${y}`}
              x={x * CELL}
              y={y * CELL}
              width={CELL}
              height={CELL}
              fill="var(--map-ink-strong)"
              opacity={0.88}
              pointerEvents="none"
            />
          ))}
      </svg>
      </div>
    </div>
  );
}

/** Подложка карты: своя картинка под сеткой с подгонкой масштаба и сдвига. */
function BackgroundPanel({
  map,
  onSet,
  onPatch,
}: {
  map: BattleMap;
  onSet: (background: BattleMap["background"]) => void;
  onPatch: (patch: {
    scale?: number;
    offsetX?: number;
    offsetY?: number;
    opacity?: number;
  }) => void;
}) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const bg = map.background;

  const pick = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setBusy(true);
      try {
        onSet({
          url: await fileToBackground(file),
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          opacity: 1,
        });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Не удалось загрузить");
      } finally {
        setBusy(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [onSet],
  );

  return (
    <section className="rounded-xl border p-3" data-testid="background-panel">
      <div className="mb-2 t-body font-semibold">Подложка</div>
      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_ACCEPT}
        aria-label="Файл подложки карты"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          aria-label="Загрузить подложку"
          onClick={() => inputRef.current?.click()}
          className="h-8 flex-1 t-caption"
        >
          <ImageIcon className="mr-1.5 h-4 w-4" />
          {busy ? "Обрабатываю…" : bg ? "Заменить" : "Загрузить картинку"}
        </Button>
        {bg && (
          <Button
            size="sm"
            variant="outline"
            aria-label="Убрать подложку"
            onClick={() => onSet(null)}
            className="h-8 px-2 t-caption"
          >
            Убрать
          </Button>
        )}
      </div>

      {bg ? (
        <div className="mt-2 space-y-2">
          <Slider
            label="Масштаб"
            ariaLabel="Масштаб подложки"
            value={bg.scale}
            min={0.2}
            max={3}
            step={0.05}
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={(scale) => onPatch({ scale })}
          />
          <Slider
            label="Сдвиг вправо"
            ariaLabel="Сдвиг подложки по горизонтали"
            value={bg.offsetX}
            min={-20}
            max={20}
            step={0.25}
            format={(v) => `${v} кл.`}
            onChange={(offsetX) => onPatch({ offsetX })}
          />
          <Slider
            label="Сдвиг вниз"
            ariaLabel="Сдвиг подложки по вертикали"
            value={bg.offsetY}
            min={-20}
            max={20}
            step={0.25}
            format={(v) => `${v} кл.`}
            onChange={(offsetY) => onPatch({ offsetY })}
          />
          <Slider
            label="Прозрачность"
            ariaLabel="Прозрачность подложки"
            value={bg.opacity}
            min={0.1}
            max={1}
            step={0.05}
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={(opacity) => onPatch({ opacity })}
          />
        </div>
      ) : (
        <p className="mt-1 t-caption text-muted-foreground">
          Своя картинка ляжет под сетку — её можно растянуть и сдвинуть, чтобы
          клетки совпали с рисунком.
        </p>
      )}
    </section>
  );
}

function Slider({
  label,
  ariaLabel,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  ariaLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between t-caption text-muted-foreground">
        {label}
        <span>{format(value)}</span>
      </span>
      <input
        type="range"
        aria-label={ariaLabel}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--color-primary)]"
      />
    </label>
  );
}

/**
 * Портрет из набора: галерея картинок, что лежат в самой программе.
 *
 * Загружать файл каждому гоблину незачем — набор уже в сборке, и выбранный
 * портрет хранится ключом. Такой ключ уезжает и на другие устройства, и на
 * стол игрокам, а своя картинка мастера остаётся только у него.
 */
function ArtPicker({
  token,
  onPatch,
}: {
  token: MapToken;
  onPatch: (patch: { art: string | null }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const gallery = useMemo(() => tokenArtGallery(), []);
  const found = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return gallery;
    return gallery.filter((item) => item.label.toLowerCase().includes(needle));
  }, [gallery, query]);

  return (
    <div className="mt-3" data-testid="art-picker">
      <div className="t-caption font-semibold uppercase tracking-wide text-muted-foreground">
        Портрет из набора
      </div>
      <div className="mt-1 flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          aria-label={`Выбрать портрет: ${token.name}`}
          onClick={() => setOpen((v) => !v)}
          className="h-8 flex-1 t-caption"
        >
          <Users className="mr-1.5 h-4 w-4" />
          {token.art ? tokenArtLabel(token.art) : "Выбрать из набора"}
        </Button>
        {token.art && (
          <Button
            size="sm"
            variant="outline"
            aria-label={`Убрать портрет: ${token.name}`}
            onClick={() => onPatch({ art: null })}
            className="h-8 px-2 t-caption"
          >
            Убрать
          </Button>
        )}
      </div>

      {open && (
        <div className="mt-2 rounded-lg border p-2">
          <Input
            aria-label="Поиск портрета"
            placeholder="Например, разбойник"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mb-2 h-8 t-caption"
          />
          <div className="grid max-h-64 grid-cols-4 gap-1.5 overflow-auto">
            {found.map((item) => (
              <button
                key={item.key}
                type="button"
                title={item.label}
                aria-label={`Портрет: ${item.label}`}
                onClick={() => {
                  onPatch({ art: item.key });
                  setOpen(false);
                }}
                className={`overflow-hidden rounded-full border-2 ${
                  token.art === item.key ? "border-primary" : "border-transparent"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tokenArtUrl(item.key)}
                  alt={item.label}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-full object-cover"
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
      <p className="mt-1 t-caption text-muted-foreground">
        {token.avatar
          ? "Сейчас показывается своя картинка — она главнее набора."
          : "Фишки из боя берут портрет по записи бестиария сами."}
      </p>
    </div>
  );
}

/** Своя картинка на фишке: файл ужимается до небольшого квадрата. */
function AvatarPicker({
  token,
  onPatch,
}: {
  token: MapToken;
  onPatch: (patch: { avatar: string | null }) => void;
}) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const pick = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setBusy(true);
      try {
        onPatch({ avatar: await fileToAvatar(file) });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Не удалось загрузить");
      } finally {
        setBusy(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [onPatch],
  );

  return (
    <div className="mt-3">
      <div className="t-caption font-semibold uppercase tracking-wide text-muted-foreground">
        Своя картинка
      </div>
      <div className="mt-1 flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={AVATAR_ACCEPT}
          aria-label="Файл картинки для фишки"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          aria-label={`Загрузить картинку: ${token.name}`}
          onClick={() => inputRef.current?.click()}
          className="h-8 flex-1 t-caption"
        >
          <ImageIcon className="mr-1.5 h-4 w-4" />
          {busy ? "Обрабатываю…" : token.avatar ? "Заменить" : "Загрузить"}
        </Button>
        {token.avatar && (
          <Button
            size="sm"
            variant="outline"
            aria-label={`Убрать картинку: ${token.name}`}
            onClick={() => onPatch({ avatar: null })}
            className="h-8 px-2 t-caption"
          >
            Убрать
          </Button>
        )}
      </div>
      <p className="mt-1 t-caption text-muted-foreground">
        Картинка обрежется по центру и уменьшится — в карте она весит считаные
        килобайты.
      </p>
    </div>
  );
}

function TokenPanel({
  map,
  token,
  linked,
  onPatch,
  onDamage,
  onRemove,
}: {
  map: BattleMap;
  token: MapToken;
  /** Фишка связана с участником текущего боя — хиты ходят в обе стороны. */
  linked: boolean;
  onPatch: (
    patch: Partial<
      Pick<
        MapToken,
        | "name"
        | "kind"
        | "size"
        | "dead"
        | "icon"
        | "color"
        | "avatar"
        | "art"
        | "hp"
        | "hpMax"
      >
    >,
  ) => void;
  onDamage: (amount: number) => void;
  onRemove: () => void;
}) {
  // Расстояние до ближайшей чужой фишки — то, что мастер считает чаще всего.
  const nearest = map.tokens
    .filter((t) => t.id !== token.id)
    .map((t) => ({ t, feet: distanceFeet(map, token, t) }))
    .sort((a, b) => a.feet - b.feet)[0];

  return (
    <section className="rounded-xl border p-3" data-testid="token-panel">
      <div className="mb-2 t-body font-semibold">Фишка</div>
      <div className="space-y-1.5">
        <Label htmlFor="token-name">Название</Label>
        <Input
          id="token-name"
          aria-label="Название выбранной фишки"
          value={token.name}
          onChange={(e) => onPatch({ name: e.target.value })}
        />
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {KIND_ORDER.map((kind) => (
          <Button
            key={kind}
            size="sm"
            variant={token.kind === kind ? "default" : "outline"}
            aria-label={`Вид фишки: ${TOKEN_KIND_LABEL[kind]}`}
            onClick={() => onPatch({ kind })}
            className="h-7 px-2 t-caption"
          >
            {TOKEN_KIND_LABEL[kind]}
          </Button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {SIZE_ORDER.map((size) => (
          <Button
            key={size}
            size="sm"
            variant={token.size === size ? "default" : "outline"}
            aria-label={`Размер фишки: ${TOKEN_SIZE_LABEL[size]}`}
            onClick={() => onPatch({ size })}
            className="h-7 px-2 t-caption"
          >
            {TOKEN_SIZE_LABEL[size]}
          </Button>
        ))}
      </div>

      <div className="mt-3 t-caption font-semibold uppercase tracking-wide text-muted-foreground">
        Значок
      </div>
      <div className="mt-1 flex flex-wrap gap-1" data-testid="token-icons">
        <button
          type="button"
          aria-label="Значок: буква имени"
          onClick={() => onPatch({ icon: null })}
          className={`h-8 w-8 rounded-md border t-caption font-bold ${
            !token.icon ? "border-primary ring-1 ring-primary" : ""
          }`}
        >
          {token.name.trim().charAt(0).toUpperCase() || "?"}
        </button>
        {TOKEN_ICONS.map((icon) => (
          <button
            key={icon.key}
            type="button"
            aria-label={`Значок: ${icon.label}`}
            title={icon.label}
            onClick={() => onPatch({ icon: icon.key })}
            className={`h-8 w-8 rounded-md border text-base ${
              token.icon === icon.key
                ? "border-primary ring-1 ring-primary"
                : ""
            }`}
          >
            {icon.glyph}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Label htmlFor="token-color" className="t-caption">
          Цвет
        </Label>
        <input
          id="token-color"
          type="color"
          aria-label="Цвет фишки"
          value={token.color ?? "#7a5c3e"}
          onChange={(e) => onPatch({ color: e.target.value })}
          className="h-8 w-12 cursor-pointer rounded border bg-background"
        />
        {token.color && (
          <Button
            size="sm"
            variant="outline"
            aria-label="Вернуть цвет по виду"
            onClick={() => onPatch({ color: null })}
            className="h-8 px-2 t-caption"
          >
            По виду
          </Button>
        )}
      </div>

      <ArtPicker token={token} onPatch={onPatch} />

      <AvatarPicker token={token} onPatch={onPatch} />

      <div className="mt-3 flex items-center gap-2">
        <span className="t-caption font-semibold uppercase tracking-wide text-muted-foreground">
          Хиты
        </span>
        {linked && (
          <span
            className="rounded-full bg-primary/10 px-1.5 py-0.5 t-caption text-primary"
            data-testid="token-linked"
          >
            связана с трекером
          </span>
        )}
      </div>
      {typeof token.hp === "number" ? (
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <span className="t-body font-semibold" data-testid="token-hp">
            {token.hp}/{token.hpMax ?? token.hp}
          </span>
          {[1, 5, 10].map((amount) => (
            <Button
              key={`d${amount}`}
              size="sm"
              variant="outline"
              aria-label={`Урон ${amount}: ${token.name}`}
              onClick={() => onDamage(amount)}
              className="h-7 px-2 t-caption"
            >
              −{amount}
            </Button>
          ))}
          <Button
            size="sm"
            variant="outline"
            aria-label={`Вылечить 5: ${token.name}`}
            onClick={() => onDamage(-5)}
            className="h-7 px-2 t-caption"
          >
            <Heart className="mr-1 h-3 w-3" />5
          </Button>
        </div>
      ) : (
        <div className="mt-1 flex items-center gap-2">
          <Input
            type="number"
            min={1}
            aria-label="Задать хиты фишки"
            placeholder="Например, 20"
            className="h-8"
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              const value = parseInt((e.target as HTMLInputElement).value, 10);
              if (value > 0) onPatch({ hp: value, hpMax: value });
            }}
          />
        </div>
      )}

      <p
        className="mt-2 t-caption text-muted-foreground"
        data-testid="token-distance"
      >
        Клетка {token.x + 1}:{token.y + 1}
        {nearest
          ? ` · до «${nearest.t.name}» ${nearest.feet} фт`
          : " · других фишек нет"}
      </p>

      <div className="mt-2 flex gap-2">
        <Button
          size="sm"
          variant={token.dead ? "default" : "outline"}
          aria-label={`Пометить павшей: ${token.name}`}
          onClick={() => onPatch({ dead: !token.dead })}
          className="flex-1"
        >
          {token.dead ? "Павшая" : "Жива"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="text-destructive"
          aria-label={`Убрать фишку: ${token.name}`}
          onClick={onRemove}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </section>
  );
}
