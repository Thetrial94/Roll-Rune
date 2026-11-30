/**
 * Расписание обмена. Проверяем правила, а не таймеры: важно, чтобы правки
 * отлёживались, плановый обмен всё-таки случался, а при уходе со страницы
 * нажитое уезжало немедленно.
 */

import { describe, expect, it } from "vitest";
import {
  nextCheckMs,
  planSync,
  PERIOD_MS,
  QUIET_MS,
  settleSync,
  type AutoSyncState,
} from "@/lib/sync-auto";

const NOW = 1_000_000;

function state(patch: Partial<AutoSyncState> = {}): AutoSyncState {
  return { lastAt: NOW, dirtyAt: null, busy: false, linked: true, ...patch };
}

describe("когда обмениваться", () => {
  it("непривязанное устройство не обменивается никогда", () => {
    expect(planSync(state({ linked: false, dirtyAt: NOW - QUIET_MS * 5 }), NOW)).toEqual({
      run: false,
    });
  });

  it("пока обмен идёт, второй не запускается", () => {
    expect(planSync(state({ busy: true, dirtyAt: NOW - QUIET_MS * 5 }), NOW)).toEqual({
      run: false,
    });
  });

  it("свежая правка ждёт тишины", () => {
    expect(planSync(state({ dirtyAt: NOW - 1000 }), NOW)).toEqual({ run: false });
  });

  it("отлежавшаяся правка уезжает", () => {
    expect(planSync(state({ dirtyAt: NOW - QUIET_MS }), NOW)).toEqual({
      run: true,
      reason: "правки",
    });
  });

  it("без правок обмен всё равно случается по расписанию", () => {
    expect(planSync(state({ lastAt: NOW - PERIOD_MS }), NOW)).toEqual({
      run: true,
      reason: "плановый",
    });
  });

  it("недавно обменивались и правок нет — ждём", () => {
    expect(planSync(state({ lastAt: NOW - 1000 }), NOW)).toEqual({ run: false });
  });

  it("при уходе со страницы правки уезжают немедленно", () => {
    expect(planSync(state({ dirtyAt: NOW - 100 }), NOW, { leaving: true })).toEqual({
      run: true,
      reason: "уход",
    });
  });

  it("при уходе без правок обмен не нужен", () => {
    expect(planSync(state(), NOW, { leaving: true })).toEqual({ run: false });
  });
});

describe("completion and edits in flight", () => {
  it("keeps an edit made while a request was in flight", () => {
    const result = settleSync(state({ dirtyAt: NOW - 100, busy: true }), 1, 2, false, NOW);
    expect(result.dirtyAt).toBe(NOW - 100);
    expect(result.busy).toBe(false);
  });
  it("acknowledges changes only after a successful exchange", () => {
    expect(settleSync(state({ dirtyAt: NOW - 500 }), 1, 1, false, NOW).dirtyAt).toBeNull();
    const retry = settleSync(state({ dirtyAt: NOW - 500 }), 1, 1, true, NOW);
    expect(retry.dirtyAt).toBe(NOW);
    expect(planSync(retry, NOW + QUIET_MS).run).toBe(true);
  });
  it("retries a failed initial pull without waiting five minutes", () => {
    const retry = settleSync(state(), 0, 0, true, NOW);
    expect(nextCheckMs(retry, NOW)).toBe(QUIET_MS);
  });
  it("keeps unresolved conflicts dirty without repeatedly retrying an unchanged decision", () => {
    const pending = settleSync(state({ dirtyAt: NOW - 100 }), 1, 1, true, NOW, true);
    expect(pending.dirtyAt).not.toBeNull();
    expect(planSync(pending, NOW + QUIET_MS).run).toBe(false);
    expect(planSync(pending, NOW + QUIET_MS, { leaving: true }).run).toBe(false);
    expect(nextCheckMs(pending, NOW)).toBe(PERIOD_MS);
    expect(planSync(pending, NOW + PERIOD_MS).run).toBe(true);
    expect(settleSync(pending, 1, 2, true, NOW, true).retryAt).toBeUndefined();
  });
});

describe("когда проверить снова", () => {
  it("с правками ждём до конца тишины", () => {
    expect(nextCheckMs(state({ dirtyAt: NOW - 5000 }), NOW)).toBe(QUIET_MS - 5000);
  });

  it("без правок ждём планового срока", () => {
    expect(nextCheckMs(state({ lastAt: NOW - 60_000 }), NOW)).toBe(PERIOD_MS - 60_000);
  });

  it("просроченный срок значит «прямо сейчас»", () => {
    expect(nextCheckMs(state({ lastAt: NOW - PERIOD_MS * 2 }), NOW)).toBe(0);
  });
});
