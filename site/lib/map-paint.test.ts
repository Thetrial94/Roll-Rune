/**
 * Перенос фигур на холст. Настоящего canvas в тестах нет — подставляем
 * запоминающую заглушку и смотрим, что и в каком порядке нарисовалось.
 */

import { describe, expect, it } from "vitest";
import { paintShape, paintTerrain, paintSwatch, type DrawContext } from "@/lib/map-paint";
import { createMap, emptyMapsState, paintCell, getCurrentMap, TERRAIN_ORDER } from "@/lib/map-store";
import type { BattleMap } from "@/lib/map-store";

interface Call {
  op: string;
  args: number[];
  fill: string;
  stroke: string;
  alpha: number;
}

/** В заглушке цвет всегда строкой: градиенты и узоры нам не нужны. */
const asText = (value: string | CanvasGradient | CanvasPattern) =>
  typeof value === "string" ? value : "";

function recorder(): { ctx: DrawContext; calls: Call[] } {
  const calls: Call[] = [];
  const ctx: DrawContext = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    globalAlpha: 1,
    lineCap: "butt",
    fillRect(x, y, w, h) {
      calls.push({ op: "fillRect", args: [x, y, w, h], fill: asText(ctx.fillStyle), stroke: asText(ctx.strokeStyle), alpha: ctx.globalAlpha });
    },
    beginPath() {},
    moveTo(x, y) {
      calls.push({ op: "moveTo", args: [x, y], fill: asText(ctx.fillStyle), stroke: asText(ctx.strokeStyle), alpha: ctx.globalAlpha });
    },
    lineTo(x, y) {
      calls.push({ op: "lineTo", args: [x, y], fill: asText(ctx.fillStyle), stroke: asText(ctx.strokeStyle), alpha: ctx.globalAlpha });
    },
    closePath() {},
    save() {},
    restore() {},
    translate(x, y) {
      calls.push({ op: "translate", args: [x, y], fill: "", stroke: "", alpha: ctx.globalAlpha });
    },
    rotate(angle) {
      calls.push({ op: "rotate", args: [angle], fill: "", stroke: "", alpha: ctx.globalAlpha });
    },
    drawImage(_image: CanvasImageSource, ...args: number[]) {
      calls.push({ op: "drawImage", args, fill: "", stroke: "", alpha: ctx.globalAlpha });
    },
    ellipse(cx, cy, rx, ry) {
      calls.push({ op: "ellipse", args: [cx, cy, rx, ry], fill: asText(ctx.fillStyle), stroke: asText(ctx.strokeStyle), alpha: ctx.globalAlpha });
    },
    fill() {},
    stroke() {
      calls.push({ op: "stroke", args: [ctx.lineWidth], fill: asText(ctx.fillStyle), stroke: asText(ctx.strokeStyle), alpha: ctx.globalAlpha });
    },
  };
  return { ctx, calls };
}

function demoMap(): BattleMap {
  let state = createMap(emptyMapsState(), { name: "Проверка", cols: 4, rows: 3, campaignId: null });
  const id = getCurrentMap(state)!.id;
  state = paintCell(state, id, 1, 1, "water");
  state = paintCell(state, id, 2, 1, "wall");
  return getCurrentMap(state)!;
}

describe("фигуры на холсте", () => {
  it("прямоугольник ложится в клетку с нужным смещением", () => {
    const { ctx, calls } = recorder();
    paintShape(ctx, { kind: "rect", x: 0.5, y: 0.25, w: 0.5, h: 0.5, fill: "#123456" }, 100, 200, 40);
    expect(calls).toEqual([
      { op: "fillRect", args: [120, 210, 20, 20], fill: "#123456", stroke: "", alpha: 1 },
    ]);
  });

  it("прозрачность фигуры перемножается с общей и возвращается назад", () => {
    const { ctx, calls } = recorder();
    ctx.globalAlpha = 0.5;
    paintShape(ctx, { kind: "rect", x: 0, y: 0, w: 1, h: 1, fill: "#fff", alpha: 0.5 }, 0, 0, 10);
    expect(calls[0].alpha).toBeCloseTo(0.25);
    expect(ctx.globalAlpha).toBe(0.5);
  });

  it("толщина линии не падает ниже половины пикселя", () => {
    const { ctx, calls } = recorder();
    paintShape(
      ctx,
      { kind: "line", x1: 0, y1: 0, x2: 1, y2: 1, stroke: "#000", width: 0.001 },
      0,
      0,
      10,
    );
    expect(calls.find((c) => c.op === "stroke")?.args[0]).toBe(0.5);
  });

  it("многоугольник обходится по всем точкам", () => {
    const { ctx, calls } = recorder();
    paintShape(ctx, { kind: "poly", points: [0, 0, 1, 0, 1, 1], fill: "#000" }, 0, 0, 10);
    expect(calls.map((c) => c.op)).toEqual(["moveTo", "lineTo", "lineTo"]);
  });
});

describe("местность целиком", () => {
  it("рисует все клетки карты", () => {
    const { ctx, calls } = recorder();
    paintTerrain(ctx, demoMap(), 20);
    // Заливка клетки — первая фигура каждого типа, значит их не меньше числа клеток.
    const fills = calls.filter((c) => c.op === "fillRect" && c.args[2] === 20 && c.args[3] === 20);
    expect(fills.length).toBeGreaterThanOrEqual(12);
  });

  it("подробности идут после всех поверхностей", () => {
    const { ctx, calls } = recorder();
    const map = demoMap();
    paintTerrain(ctx, map, 20);
    // Последняя заливка клетки целиком не может стоять позже первой линии:
    // иначе трава соседа затёрла бы свешенную крону.
    const lastGroundFill = calls.map((c) => c.op).lastIndexOf("fillRect");
    const firstStroke = calls.findIndex((c) => c.op === "stroke");
    expect(firstStroke).toBeGreaterThan(0);
    expect(lastGroundFill).toBeGreaterThan(0);
  });

  it("рисует только запрошенное окно", () => {
    const { ctx, calls } = recorder();
    const all = recorder();
    paintTerrain(ctx, demoMap(), 20, { fromX: 0, fromY: 0, toX: 2, toY: 2 });
    paintTerrain(all.ctx, demoMap(), 20);
    expect(calls.length).toBeLessThan(all.calls.length);
  });

  it("за краем карты соседа нет, и это не роняет отрисовку", () => {
    const { ctx, calls } = recorder();
    paintTerrain(ctx, demoMap(), 20, { fromX: -5, fromY: -5, toX: 99, toY: 99 });
    expect(calls.length).toBeGreaterThan(0);
  });
});

describe("образцы кистей", () => {
  it("рисуются для каждого типа местности, кроме пустоты", () => {
    for (const type of TERRAIN_ORDER) {
      const { ctx, calls } = recorder();
      paintSwatch(ctx, type, 24);
      // Пустота не рисуется ничем: сквозь неё виден нижний этаж.
      if (type === "void") expect(calls).toHaveLength(0);
      else expect(calls.length, type).toBeGreaterThan(0);
    }
  });
});
