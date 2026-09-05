/**
 * Шаги игроков на столе: разбор чужих данных, склейка списка и то, что мастер
 * не применяет один и тот же шаг дважды.
 */

import { describe, expect, it, beforeEach, vi } from "vitest";
import {
  MAX_MOVES,
  MOVE_TTL_MS,
  markApplied,
  mergeMove,
  parseMove,
  parseMoves,
  pendingMoves,
  type TableMove,
} from "@/lib/table-moves";
import { sendTableMove, fetchTableMoves } from "@/lib/table-client";

const AT = "2026-09-05T12:00:00.000Z";

function move(token: string, x: number, y: number, at = AT): TableMove {
  return { token, x, y, at };
}

describe("разбор шага", () => {
  it("берёт фишку и клетку", () => {
    expect(parseMove({ token: "t1", x: 3, y: 4 }, AT)).toEqual({
      token: "t1",
      x: 3,
      y: 4,
      at: AT,
    });
  });

  it("время ставит сервер, а не отправитель", () => {
    const parsed = parseMove({ token: "t1", x: 1, y: 1, at: "враньё" }, AT);
    expect(parsed?.at).toBe(AT);
  });

  it("дробные клетки округляются", () => {
    expect(parseMove({ token: "t1", x: 2.4, y: 7.6 }, AT)).toMatchObject({ x: 2, y: 8 });
  });

  it("отрицательные и запредельные клетки не принимаются", () => {
    expect(parseMove({ token: "t1", x: -1, y: 0 }, AT)).toBeNull();
    expect(parseMove({ token: "t1", x: 0, y: 100000 }, AT)).toBeNull();
  });

  it("без фишки и с нечисловой клеткой шага нет", () => {
    expect(parseMove({ x: 1, y: 1 }, AT)).toBeNull();
    expect(parseMove({ token: "t1", x: "влево", y: 1 }, AT)).toBeNull();
    expect(parseMove(null, AT)).toBeNull();
    expect(parseMove("t1", AT)).toBeNull();
  });

  it("имя игрока обрезается по длине", () => {
    const parsed = parseMove({ token: "t1", x: 1, y: 1, by: "и".repeat(200) }, AT);
    expect(parsed?.by?.length).toBe(64);
  });

  it("испорченный список из хранилища не роняет чтение", () => {
    expect(parseMoves("не список")).toEqual([]);
    expect(parseMoves([{ token: "t1", x: 1, y: 1, at: AT }, null, { x: 1 }])).toHaveLength(1);
  });
});

describe("список шагов", () => {
  it("новый шаг той же фишки затирает прежний", () => {
    const first = move("t1", 1, 1);
    const second = move("t1", 5, 5, "2026-09-05T12:00:10.000Z");
    const list = mergeMove([first], second);
    expect(list).toEqual([second]);
  });

  it("шаги разных фишек живут рядом", () => {
    const list = mergeMove([move("t1", 1, 1)], move("t2", 2, 2));
    expect(list).toHaveLength(2);
  });

  it("протухшие шаги выбрасываются", () => {
    const old = move("t1", 1, 1, "2026-09-05T11:00:00.000Z");
    const list = mergeMove([old], move("t2", 2, 2), Date.parse(AT));
    expect(Date.parse(AT) - Date.parse(old.at)).toBeGreaterThan(MOVE_TTL_MS);
    expect(list.map((m) => m.token)).toEqual(["t2"]);
  });

  it("список не растёт без предела", () => {
    let list: TableMove[] = [];
    for (let i = 0; i < MAX_MOVES + 20; i += 1) list = mergeMove(list, move(`t${i}`, 1, 1));
    expect(list).toHaveLength(MAX_MOVES);
  });
});

describe("что мастер ещё не применял", () => {
  it("незнакомый шаг применяется", () => {
    expect(pendingMoves([move("t1", 1, 1)], {})).toHaveLength(1);
  });

  it("уже применённый шаг второй раз не берётся", () => {
    const one = move("t1", 1, 1);
    const applied = markApplied({}, [one]);
    expect(pendingMoves([one], applied)).toHaveLength(0);
  });

  it("следующий шаг той же фишки применяется", () => {
    const applied = markApplied({}, [move("t1", 1, 1)]);
    const next = move("t1", 4, 4, "2026-09-05T12:00:30.000Z");
    expect(pendingMoves([next], applied)).toEqual([next]);
  });

  it("отметка не откатывается назад более старым шагом", () => {
    const applied = markApplied({}, [move("t1", 4, 4, "2026-09-05T12:00:30.000Z")]);
    const back = markApplied(applied, [move("t1", 1, 1)]);
    // Ключ отметки — вид шага и фишка: метка и шаг одной фишки не мешают
    // друг другу.
    expect(back["move:t1"]).toBe("2026-09-05T12:00:30.000Z");
  });

  it("метка не затирает шаг той же фишки и наоборот", () => {
    const step = move("t1", 1, 1);
    const ping = { ...move("t1", 8, 8, "2026-09-05T12:00:05.000Z"), kind: "ping" as const };
    const list = mergeMove([step], ping);
    expect(list).toHaveLength(2);

    const applied = markApplied({}, [step]);
    // Шаг применён, а метка — ещё нет.
    expect(pendingMoves(list, applied)).toEqual([ping]);
  });
});

describe("сеть", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
      },
    };
  });

  function fakeFetch(handler: (url: string, init?: RequestInit) => unknown, status = 200) {
    return vi.fn(async (url: string, init?: RequestInit) => ({
      ok: status < 400,
      status,
      json: async () => handler(url, init),
    })) as unknown as typeof fetch;
  }

  it("шаг уходит на сервер телом запроса", async () => {
    let body: Record<string, unknown> = {};
    global.fetch = fakeFetch((_url, init) => {
      body = JSON.parse(String(init?.body));
      return { version: 3 };
    });
    const result = await sendTableMove("http://s", "ACEFHJ", "t1", 4, 6, "Мираэль");
    expect(result.ok).toBe(true);
    expect(body).toEqual({ code: "ACEFHJ", token: "t1", x: 4, y: 6, by: "Мираэль" });
  });

  it("закрытый стол объясняется словами", async () => {
    global.fetch = fakeFetch(() => ({}), 404);
    const result = await sendTableMove("http://s", "ACEFHJ", "t1", 1, 1);
    expect(result).toEqual({ ok: false, error: "Мастер закрыл стол" });
  });

  it("неверный код до сети не доходит", async () => {
    global.fetch = fakeFetch(() => ({}));
    const result = await sendTableMove("http://s", "нет", "t1", 1, 1);
    expect(result.ok).toBe(false);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("мастер спрашивает шаги с версией", async () => {
    let seen = "";
    global.fetch = fakeFetch((url) => {
      seen = url;
      return { version: 5, unchanged: true };
    });
    const result = await fetchTableMoves("http://s", "ACEFHJ", 5);
    expect(seen).toContain("since=5");
    expect(result.ok && result.data.unchanged).toBe(true);
  });

  it("шаги приходят списком", async () => {
    global.fetch = fakeFetch(() => ({ version: 6, moves: [move("t1", 2, 3)] }));
    const result = await fetchTableMoves("http://s", "ACEFHJ", 5);
    expect(result.ok && result.data.moves).toEqual([move("t1", 2, 3)]);
  });
});
