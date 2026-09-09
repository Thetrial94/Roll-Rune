import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { allFeats } from "@/lib/feats-data";
import { SPELLS } from "@/lib/magic-spells";
import { shopData } from "@/lib/data";
import { RITUALS } from "@/lib/rituals";

/**
 * Одно понятие — одно слово.
 *
 * В наборе жили сразу две пары терминов: «КС» и «СЛ» для класса сложности,
 * «хиты» и «ОЗ» для очков здоровья. Игрок видел то одно, то другое в соседних
 * карточках. Интерфейс говорит «КС» и «хиты» — данные теперь тоже.
 */
const player = (): [string, string][] => {
  const out: [string, string][] = [];
  for (const f of allFeats) {
    out.push([`черта ${f.id}`, f.effect]);
    if (f.description) out.push([`черта/оп ${f.id}`, f.description]);
  }
  for (const s of SPELLS) out.push([`закл ${s.id}`, `${s.short} ${s.targets ?? ""} ${s.area ?? ""} ${s.range ?? ""}`]);
  for (const i of shopData) out.push([`предмет ${i.slug}`, `${i.description} ${i.shortDescription}`]);
  for (const r of RITUALS) out.push([`ритуал ${r.id}`, `${r.short} ${r.failure ?? ""}`]);
  return out;
};

const found = (re: RegExp) => player().filter(([, t]) => re.test(t)).map(([k]) => k);

describe("единая терминология в текстах, которые видит игрок", () => {
  it("класс сложности называется «КС», а не «СЛ»", () => {
    expect(found(/(^|[^А-Яа-яA-Za-z])СЛ([^А-Яа-яA-Za-z]|$)/)).toEqual([]);
  });

  it("очки здоровья называются хитами, а не «ОЗ»", () => {
    expect(found(/(^|[^А-Яа-яA-Za-z])ОЗ([^А-Яа-яA-Za-z]|$)/)).toEqual([]);
  });

  it("кости пишутся по-русски: 2к8, а не 2d8", () => {
    expect(found(/(^|[^A-Za-z0-9])\d+d\d+([^A-Za-z0-9]|$)/)).toEqual([]);
  });

  it("«Bulk» переведён: в данных и в интерфейсе только «Груз»", () => {
    expect(found(/(^|[^A-Za-z])Bulk([^A-Za-z]|$)/)).toEqual([]);
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx$/.test(e.name) && !e.name.includes(".test.")) {
          // Только строки для игрока: имена полей и переменных (bulkTenths,
          // formatBulk) остаются английскими, как и весь остальной код.
          const src = readFileSync(p, "utf8");
          for (const line of src.split("\n")) {
            if (/[А-Яа-я]/.test(line) && /(^|[^A-Za-z])Bulk([^A-Za-z]|$)/.test(line)) {
              bad.push(`${p}: ${line.trim().slice(0, 70)}`);
            }
          }
        }
      }
    };
    for (const d of ["components", "app"]) walk(d);
    expect(bad).toEqual([]);
  });

  it("служебная пометка о сверке не попадает в описание предмета", () => {
    expect(found(/Archives of Nethys/)).toEqual([]);
  });

  it("описание черты не повторяет английское название заглушкой", () => {
    expect(allFeats.filter((f) => / — родословная черта\.?$/.test(f.description)).map((f) => f.id)).toEqual([]);
  });

  it("в интерфейсе тоже «КС», а не «СЛ»", () => {
    const dirs = ["components", "app"];
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name) && !e.name.includes(".test.")) {
          const src = readFileSync(p, "utf8");
          if (/(^|[^А-Яа-яA-Za-z])СЛ([^А-Яа-яA-Za-z]|$)/.test(src)) bad.push(p);
        }
      }
    };
    for (const d of dirs) walk(d);
    expect(bad).toEqual([]);
  });
});
