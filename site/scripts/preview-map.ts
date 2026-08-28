/**
 * Картинка-образец местности: как выглядят клетки, нарисованные кодом.
 *
 * Служебный инструмент разработки — не входит в приложение. Складывает
 * демонстрационную карту, прогоняет её через тот же lib/map-art.ts, что и
 * приложение, и пишет SVG: так рисунок можно посмотреть до сборки.
 */

import fs from "node:fs";
import { tileArt, type Shape } from "../lib/map-art";
import { PROP_ORDER, propArt } from "../lib/map-props";
import { TERRAIN_ORDER, type Terrain } from "../lib/map-store";

const CELL = 48;

function svgFor(shape: Shape, ox: number, oy: number): string {
  const px = (v: number, o: number) => (o + v * CELL).toFixed(2);
  const len = (v: number) => (v * CELL).toFixed(2);
  const alpha = shape.alpha === undefined ? "" : ` opacity="${shape.alpha}"`;

  switch (shape.kind) {
    case "rect":
      return `<rect x="${px(shape.x, ox)}" y="${px(shape.y, oy)}" width="${len(shape.w)}" height="${len(shape.h)}" fill="${shape.fill}"${alpha}/>`;
    case "circle":
      return `<circle cx="${px(shape.cx, ox)}" cy="${px(shape.cy, oy)}" r="${len(shape.r)}" fill="${shape.fill}"${alpha}/>`;
    case "ellipse":
      return `<ellipse cx="${px(shape.cx, ox)}" cy="${px(shape.cy, oy)}" rx="${len(shape.rx)}" ry="${len(shape.ry)}" fill="${shape.fill}"${alpha}/>`;
    case "poly": {
      const pts: string[] = [];
      for (let i = 0; i < shape.points.length; i += 2) {
        pts.push(`${px(shape.points[i], ox)},${px(shape.points[i + 1], oy)}`);
      }
      return `<polygon points="${pts.join(" ")}" fill="${shape.fill}"${alpha}/>`;
    }
    case "line":
      return `<line x1="${px(shape.x1, ox)}" y1="${px(shape.y1, oy)}" x2="${px(shape.x2, ox)}" y2="${px(shape.y2, oy)}" stroke="${shape.stroke}" stroke-width="${len(shape.width)}"${shape.round ? ' stroke-linecap="round"' : ""}${alpha}/>`;
  }
}

/** Демонстрационная карта: кусок леса, река с мостом, руины и дорога. */
function demoMap(cols: number, rows: number): Terrain[][] {
  const grid: Terrain[][] = [];
  for (let y = 0; y < rows; y += 1) {
    grid.push(new Array<Terrain>(cols).fill("grass"));
  }
  const put = (x: number, y: number, t: Terrain) => {
    if (x >= 0 && y >= 0 && x < cols && y < rows) grid[y][x] = t;
  };

  // Река поперёк с мостом.
  const riverY = Math.floor(rows * 0.55);
  for (let x = 0; x < cols; x += 1) {
    put(x, riverY - 1, "water");
    put(x, riverY, "deep");
    put(x, riverY + 1, "water");
  }
  const bridgeX = Math.floor(cols * 0.62);
  for (let dy = -2; dy <= 2; dy += 1) put(bridgeX, riverY + dy, "bridge");

  // Дорога сверху к мосту.
  for (let y = 0; y < riverY - 1; y += 1) put(bridgeX, y, "road");
  for (let y = riverY + 2; y < rows; y += 1) put(bridgeX, y, "road");
  for (let x = bridgeX; x < cols; x += 1) put(x, 3, "road");

  // Роща слева.
  for (let y = 1; y < riverY - 2; y += 1) {
    for (let x = 1; x < 7; x += 1) {
      if ((x * 7 + y * 13) % 5 < 3) put(x, y, "forest");
      else if ((x * 5 + y * 11) % 7 === 0) put(x, y, "bush");
    }
  }
  put(3, 5, "tree");
  put(6, 2, "tree");

  // Развалины справа снизу: стены, пол, дверь, окно, обломки.
  const rx = 2;
  const ry = riverY + 3;
  for (let x = rx; x < rx + 8; x += 1) {
    put(x, ry, "wall");
    put(x, ry + 5, "wall");
  }
  for (let y = ry; y <= ry + 5; y += 1) {
    put(rx, y, "wall");
    put(rx + 7, y, "wall");
  }
  for (let y = ry + 1; y < ry + 5; y += 1) {
    for (let x = rx + 1; x < rx + 7; x += 1) put(x, y, "floor");
  }
  put(rx + 3, ry, "door");
  put(rx + 5, ry, "window");
  put(rx + 7, ry + 3, "doorOpen");
  put(rx + 2, ry + 2, "rubble");
  put(rx + 5, ry + 3, "pit");
  put(rx + 4, ry + 2, "stairs");
  put(rx + 4, ry + 3, "stairs");

  // Прочее: песок у воды, болото, снег и лёд, лава в углу.
  for (let x = 0; x < 5; x += 1) put(x, riverY + 2, "sand");
  put(8, riverY + 2, "swamp");
  put(9, riverY + 2, "swamp");
  for (let x = cols - 5; x < cols; x += 1) {
    put(x, rows - 2, "lava");
    put(x, rows - 1, "lava");
  }
  for (let x = cols - 4; x < cols; x += 1) {
    put(x, riverY + 3, "snow");
    put(x, riverY + 4, "ice");
  }
  return grid;
}

function render(grid: Terrain[][], title: string): string {
  const rows = grid.length;
  const cols = grid[0].length;
  const at = (x: number, y: number) => (dx: number, dy: number) =>
    grid[y + dy]?.[x + dx] ?? null;

  const ground: string[] = [];
  const detail: string[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const art = tileArt(grid[y][x], x, y, at(x, y));
      for (const s of art.ground) ground.push(svgFor(s, x * CELL, y * CELL));
      for (const s of art.detail) detail.push(svgFor(s, x * CELL, y * CELL));
    }
  }

  const grid_lines: string[] = [];
  for (let c = 0; c <= cols; c += 1) {
    grid_lines.push(
      `<line x1="${c * CELL}" y1="0" x2="${c * CELL}" y2="${rows * CELL}" stroke="#2b2721" stroke-width="${c % 5 === 0 ? 1.4 : 0.6}" opacity="${c % 5 === 0 ? 0.4 : 0.2}"/>`,
    );
  }
  for (let r = 0; r <= rows; r += 1) {
    grid_lines.push(
      `<line x1="0" y1="${r * CELL}" x2="${cols * CELL}" y2="${r * CELL}" stroke="#2b2721" stroke-width="${r % 5 === 0 ? 1.4 : 0.6}" opacity="${r % 5 === 0 ? 0.4 : 0.2}"/>`,
    );
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * CELL}" height="${rows * CELL}" viewBox="0 0 ${cols * CELL} ${rows * CELL}">`,
    `<title>${title}</title>`,
    ground.join(""),
    detail.join(""),
    grid_lines.join(""),
    `</svg>`,
  ].join("\n");
}

/** Полоса образцов: каждый тип по три клетки подряд, с подписью. */
function swatches(): string {
  const types = TERRAIN_ORDER;
  const perRow = 7;
  const cellsEach = 3;
  const rows = Math.ceil(types.length / perRow);
  const width = perRow * cellsEach * CELL;
  const height = rows * (CELL + 22);

  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="#1b1713"/>`,
  ];

  types.forEach((type, index) => {
    const col = index % perRow;
    const row = Math.floor(index / perRow);
    const ox = col * cellsEach * CELL;
    const oy = row * (CELL + 22);
    const ground: string[] = [];
    const detail: string[] = [];
    for (let i = 0; i < cellsEach; i += 1) {
      const art = tileArt(type, i, row * 3 + index, () => type);
      for (const s of art.ground) ground.push(svgFor(s, ox + i * CELL, oy));
      for (const s of art.detail) detail.push(svgFor(s, ox + i * CELL, oy));
    }
    out.push(ground.join(""), detail.join(""));
    out.push(
      `<text x="${ox + 4}" y="${oy + CELL + 15}" fill="#d9cbb4" font-family="sans-serif" font-size="12">${type}</text>`,
    );
  });

  out.push("</svg>");
  return out.join("\n");
}

/** Полоса предметов: каждый на своей клетке пола, с подписью. */
function props(): string {
  const perRow = 7;
  const rows = Math.ceil(PROP_ORDER.length / perRow);
  const width = perRow * CELL * 2;
  const height = rows * (CELL * 2 + 22);
  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="#1b1713"/>`,
  ];
  PROP_ORDER.forEach((kind, index) => {
    const col = index % perRow;
    const row = Math.floor(index / perRow);
    const ox = col * CELL * 2;
    const oy = row * (CELL * 2 + 22);
    const floor = tileArt("floor", col, row, () => "floor");
    for (const s of [...floor.ground, ...floor.detail]) {
      out.push(svgFor({ ...s }, ox, oy).replace(/(x|y|cx|cy|x1|y1|x2|y2)="([\d.]+)"/g, (m) => m));
    }
    out.push(`<g transform="translate(${ox},${oy}) scale(2)">`);
    for (const s of [...floor.ground, ...floor.detail]) out.push(svgFor(s, 0, 0));
    for (const s of propArt(kind, col, row)) out.push(svgFor(s, 0, 0));
    out.push(`</g>`);
    out.push(
      `<text x="${ox + 4}" y="${oy + CELL * 2 + 15}" fill="#d9cbb4" font-family="sans-serif" font-size="12">${kind}</text>`,
    );
  });
  out.push("</svg>");
  return out.join("\n");
}

const [, , what = "map", out = "/tmp/preview.svg"] = process.argv;
const svg =
  what === "swatches"
    ? swatches()
    : what === "props"
      ? props()
      : render(demoMap(22, 18), "Образец местности");
fs.writeFileSync(out, svg);
console.log(`готово: ${out}, ${(svg.length / 1024).toFixed(0)} КБ`);
