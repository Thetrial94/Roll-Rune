import { describe, it, expect } from "vitest";
import {
  exportSize,
  exportFileName,
  captionText,
  tokensForExport,
  isTokenHidden,
  tokenFootprint,
  tokenInitial,
  fogAlpha,
  imageUrls,
  drawMap,
  EXPORT_CELL,
  CAPTION_HEIGHT,
  EXPORT_KIND_FILL,
  type DrawTarget,
} from "@/lib/map-export";
import { createMap, emptyMapsState, addToken, setFog, getCurrentMap } from "@/lib/map-store";
import type { BattleMap, MapToken } from "@/lib/map-store";

function baseMap(patch: Partial<BattleMap> = {}): BattleMap {
  const state = createMap(emptyMapsState(), {
    name: "Склеп",
    campaignId: "c1",
    cols: 10,
    rows: 8,
  });
  const map = getCurrentMap(state)!;
  return { ...map, ...patch };
}

function token(patch: Partial<MapToken> = {}): MapToken {
  return {
    id: "t1",
    name: "Гоблин",
    kind: "foe",
    size: "medium",
    x: 0,
    y: 0,
    ...patch,
  };
}

/** Запись вызовов вместо настоящего canvas: проверяем слои и геометрию. */
function recorder() {
  const calls: string[] = [];
  const state = { fillStyle: "", strokeStyle: "", globalAlpha: 1 };
  const ctx = {
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    beginPath: () => calls.push("beginPath"),
    moveTo: (x: number, y: number) => calls.push(`moveTo ${x} ${y}`),
    lineTo: (x: number, y: number) => calls.push(`lineTo ${x} ${y}`),
    arc: (x: number, y: number, r: number) => calls.push(`arc ${x} ${y} ${r}`),
    // Местность рисуется фигурами из lib/map-art: нужны эллипсы и замыкание
    // контура. В записи они не участвуют — важен порядок слоёв, а не трава.
    ellipse: () => {},
    closePath: () => {},
    fill: () => calls.push(`fill ${state.fillStyle}`),
    stroke: () => calls.push(`stroke ${state.strokeStyle}`),
    clip: () => calls.push("clip"),
    fillRect: (x: number, y: number, w: number, h: number) =>
      calls.push(`fillRect ${state.fillStyle} ${x} ${y} ${w} ${h} a=${state.globalAlpha}`),
    fillText: (text: string, x: number, y: number) =>
      calls.push(`fillText ${text} ${x} ${y}`),
    scale: (x: number, y: number) => calls.push(`scale ${x} ${y}`),
    drawImage: (_img: unknown, ...args: number[]) =>
      calls.push(`drawImage ${args.join(" ")} a=${state.globalAlpha}`),
    lineWidth: 1,
    lineCap: "butt" as CanvasLineCap,
    font: "",
    textAlign: "",
    get fillStyle() {
      return state.fillStyle;
    },
    set fillStyle(value: string) {
      state.fillStyle = value;
    },
    get strokeStyle() {
      return state.strokeStyle;
    },
    set strokeStyle(value: string) {
      state.strokeStyle = value;
    },
    get globalAlpha() {
      return state.globalAlpha;
    },
    set globalAlpha(value: number) {
      state.globalAlpha = value;
    },
  } as unknown as DrawTarget;
  return { ctx, calls };
}

describe("размер и имя файла", () => {
  it("картинка считается по клеткам и множителю", () => {
    const size = exportSize(baseMap(), { mode: "gm", scale: 2 });
    expect(size.boardWidth).toBe(10 * EXPORT_CELL);
    expect(size.boardHeight).toBe(8 * EXPORT_CELL);
    expect(size.width).toBe(10 * EXPORT_CELL * 2);
    expect(size.height).toBe((8 * EXPORT_CELL + CAPTION_HEIGHT) * 2);
  });

  it("подпись можно убрать", () => {
    const size = exportSize(baseMap(), { mode: "gm", caption: false });
    expect(size.captionHeight).toBe(0);
    expect(size.height).toBe(8 * EXPORT_CELL * size.scale);
  });

  it("множитель держится в разумных пределах", () => {
    expect(exportSize(baseMap(), { mode: "gm", scale: 99 }).scale).toBe(4);
    expect(exportSize(baseMap(), { mode: "gm", scale: 0 }).scale).toBe(1);
  });

  it("имя файла берётся из названия карты и пишется латиницей", () => {
    expect(exportFileName(baseMap(), "players")).toBe("sklep-players.png");
    expect(exportFileName(baseMap({ name: "Тронный зал!" }), "gm")).toBe(
      "tronnyy-zal-gm.png",
    );
  });

  it("имя без единой буквы латиницей не остаётся пустым", () => {
    expect(exportFileName(baseMap({ name: "!!!" }), "gm")).toBe("map-gm.png");
  });

  it("подпись говорит масштаб клетки", () => {
    expect(captionText(baseMap(), "players")).toContain("1 клетка — 5 фт");
  });
});

describe("что видно игрокам", () => {
  function withFog(): BattleMap {
    const state = createMap(emptyMapsState(), { name: "Склеп", cols: 10, rows: 8 });
    const map = getCurrentMap(state)!;
    let next = addToken(state, map.id, { name: "Гоблин", kind: "foe", x: 0, y: 0 });
    next = addToken(next, map.id, { name: "Мираэль", kind: "player", x: 5, y: 5 });
    next = setFog(next, map.id, 0, 0, true);
    return getCurrentMap(next)!;
  }

  it("фишка под туманом считается скрытой", () => {
    const map = withFog();
    const hidden = map.tokens.find((t) => t.name === "Гоблин")!;
    const seen = map.tokens.find((t) => t.name === "Мираэль")!;
    expect(isTokenHidden(map, hidden)).toBe(true);
    expect(isTokenHidden(map, seen)).toBe(false);
  });

  it("в раздатке скрытых фишек нет, а мастеру видны все", () => {
    const map = withFog();
    expect(tokensForExport(map, "players").map((t) => t.name)).toEqual([
      "Мираэль",
    ]);
    expect(tokensForExport(map, "gm")).toHaveLength(2);
  });

  it("большая фишка видна, если хоть одна её клетка открыта", () => {
    const map = withFog();
    const big = token({ id: "big", size: "large", x: 0, y: 0 });
    expect(tokenFootprint(big)).toHaveLength(4);
    expect(isTokenHidden({ ...map, tokens: [big] }, big)).toBe(false);
  });

  it("без тумана скрытых фишек не бывает", () => {
    const map = baseMap({ tokens: [token()] });
    expect(isTokenHidden(map, map.tokens[0])).toBe(false);
  });

  it("игрокам туман глухой, мастеру — просвечивает", () => {
    expect(fogAlpha("players")).toBe(1);
    expect(fogAlpha("gm")).toBeLessThan(1);
  });

  it("картинки скрытых фишек в раздатку не грузятся", () => {
    const map = withFog();
    const withAvatars = {
      ...map,
      tokens: map.tokens.map((t) => ({ ...t, avatar: `data:${t.name}` })),
    };
    expect(imageUrls(withAvatars, "players")).toEqual(["data:Мираэль"]);
    expect(imageUrls(withAvatars, "gm")).toHaveLength(2);
  });
});

describe("рисование слоями", () => {
  it("местность ложится первой, подпись последней", () => {
    const { ctx, calls } = recorder();
    drawMap(ctx, baseMap(), { mode: "gm" });
    expect(calls[1]).toContain("scale 2 2");
    expect(calls[2]).toContain("fillRect");
    expect(calls[calls.length - 2]).toContain("fillText Склеп");
  });

  it("фишка рисуется кругом своего цвета с буквой имени", () => {
    const { ctx, calls } = recorder();
    drawMap(ctx, baseMap({ tokens: [token({ x: 1, y: 1 })] }), {
      mode: "gm",
      caption: false,
    });
    expect(calls.some((c) => c === `fill ${EXPORT_KIND_FILL.foe}`)).toBe(true);
    expect(calls.some((c) => c.startsWith("fillText Г"))).toBe(true);
  });

  it("свой цвет фишки важнее цвета по виду", () => {
    const { ctx, calls } = recorder();
    drawMap(ctx, baseMap({ tokens: [token({ color: "#123456" })] }), {
      mode: "gm",
    });
    expect(calls.some((c) => c === "fill #123456")).toBe(true);
  });

  it("значок вместо буквы, если он выбран", () => {
    const { ctx, calls } = recorder();
    drawMap(ctx, baseMap({ tokens: [token({ icon: "dragon" })] }), {
      mode: "gm",
    });
    expect(calls.some((c) => c.startsWith("fillText Г"))).toBe(false);
  });

  it("полоска хитов рисуется по доле здоровья", () => {
    const { ctx, calls } = recorder();
    drawMap(
      ctx,
      baseMap({ tokens: [token({ hp: 5, hpMax: 10, x: 0, y: 0 })] }),
      { mode: "gm", scale: 1, caption: false },
    );
    const bar = calls.find((c) => c.startsWith("fillRect #c0492c"));
    expect(bar).toBeTruthy();
    expect(bar).toContain(`${(EXPORT_CELL - 6) / 2}`);
  });

  it("павшая фишка бледнее живой", () => {
    const { ctx, calls } = recorder();
    drawMap(ctx, baseMap({ tokens: [token({ dead: true })] }), { mode: "gm" });
    expect(calls.some((c) => c.includes("a=0.35"))).toBe(true);
  });

  it("подложка рисуется, когда картинка загружена", () => {
    const map = baseMap({
      background: {
        url: "data:фон",
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        opacity: 0.5,
      },
    });
    const images = new Map<string, CanvasImageSource>([
      ["data:фон", {} as CanvasImageSource],
    ]);
    const { ctx, calls } = recorder();
    drawMap(ctx, map, { mode: "gm" }, images);
    expect(calls.some((c) => c.startsWith("drawImage 0 0"))).toBe(true);
  });

  it("без загруженной картинки подложка пропускается", () => {
    const map = baseMap({
      background: {
        url: "data:фон",
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        opacity: 0.5,
      },
    });
    const { ctx, calls } = recorder();
    drawMap(ctx, map, { mode: "gm" });
    expect(calls.some((c) => c.startsWith("drawImage"))).toBe(false);
  });

  it("туман закрашивает скрытые клетки", () => {
    const state = createMap(emptyMapsState(), { name: "Склеп", cols: 4, rows: 4 });
    const map = getCurrentMap(state)!;
    const fogged = getCurrentMap(setFog(state, map.id, 2, 3, true))!;
    const { ctx, calls } = recorder();
    drawMap(ctx, fogged, { mode: "players", scale: 1, caption: false });
    expect(
      calls.some((c) => c === `fillRect #141210 ${2 * EXPORT_CELL} ${3 * EXPORT_CELL} ${EXPORT_CELL} ${EXPORT_CELL} a=1`),
    ).toBe(true);
  });

  it("первая буква имени берётся заглавной", () => {
    expect(tokenInitial("гоблин")).toBe("Г");
    expect(tokenInitial("  ")).toBe("?");
  });
});

describe("портреты из набора в выгрузке", () => {
  it("картинка фишки попадает в список загрузки, даже если она из набора", () => {
    const map = baseMap({
      tokens: [
        token({ id: "t1", art: "goblin-warrior" }),
        token({ id: "t2", x: 2, avatar: "data:image/png;base64,AAA" }),
        token({ id: "t3", x: 3 }),
      ],
    });
    const urls = imageUrls(map, "players");
    expect(urls.some((u) => u.includes("goblin-warrior"))).toBe(true);
    expect(urls).toContain("data:image/png;base64,AAA");
    // Фишка без картинки ничего в список не добавляет.
    expect(urls.filter((u) => u.includes("tokens/") || u.startsWith("data:"))).toHaveLength(2);
  });
});
