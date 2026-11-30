import { describe, it, expect } from "vitest";
import {
  ago,
  describeStatus,
  nextStatus,
  parseStatus,
  stateOf,
} from "@/lib/sync-status";
import { describeOutcomes, type SyncOutcome } from "@/lib/sync-client";

const none = (key: string, extra: Partial<SyncOutcome> = {}): SyncOutcome => ({
  key,
  action: "none",
  ...extra,
});

describe("состояние обмена", () => {
  it("все ключи с ошибкой сети — это «нет связи»", () => {
    expect(
      stateOf([
        { error: "Failed to fetch" },
        { error: "Failed to fetch" },
      ]),
    ).toBe("offline");
  });

  it("отказ по входу важнее сети: чинится он иначе", () => {
    expect(
      stateOf([{ error: "Сессия истекла", authExpired: true }, { error: "x" }]),
    ).toBe("auth");
  });

  it("частичный сбой не выдаётся за полную синхронизацию", () => {
    expect(stateOf([{}, { error: "слишком велико" }])).toBe("error");
    const status = nextStatus({ state: "ok", at: 1000, okAt: 1000 }, [{}, { error: "quota" }], 2000);
    expect(status.okAt).toBe(1000);
    expect(describeStatus(status, 2000)).toContain("Часть данных не синхронизирована");
    expect(parseStatus(JSON.stringify(status))).toEqual(status);
  });

  it("пустой проход — не сбой", () => {
    expect(stateOf([])).toBe("ok");
  });

  it("время последнего удачного обмена не теряется при сбое", () => {
    const first = nextStatus(null, [{}], 1000);
    const failed = nextStatus(first, [{ error: "x" }], 5000);
    expect(failed).toEqual({ state: "offline", at: 5000, okAt: 1000 });
  });

  it("повреждённая запись не роняет экран", () => {
    expect(parseStatus("{")).toBeNull();
    expect(parseStatus(JSON.stringify({ state: "что-то", at: 1 }))).toBeNull();
    expect(parseStatus(null)).toBeNull();
  });
});

describe("«давно ли»", () => {
  it.each([
    [10_000, "только что"],
    [60_000, "1 минуту назад"],
    [2 * 60_000, "2 минуты назад"],
    [5 * 60_000, "5 минут назад"],
    [11 * 60_000, "11 минут назад"],
    [21 * 60_000, "21 минуту назад"],
    [3 * 3_600_000, "3 часа назад"],
    [5 * 3_600_000, "5 часов назад"],
    [2 * 86_400_000, "2 дня назад"],
    [36 * 86_400_000, "36 дней назад"],
  ])("%i мс → %s", (ms, text) => {
    expect(ago(ms)).toBe(text);
  });
});

describe("слова на экране", () => {
  it("просроченный вход не называется обрывом сети (именно это ввело в заблуждение)", () => {
    const outcomes = [none("a", { error: "Сессия истекла", authExpired: true })];
    expect(describeOutcomes(outcomes)).toContain("Сессия истекла");
    expect(describeOutcomes(outcomes)).not.toMatch(/нет связи/i);
    expect(describeStatus(nextStatus(null, outcomes, 1), 2)).toContain(
      "войдите заново",
    );
  });

  it("настоящий обрыв сети называется обрывом и обещает повтор", () => {
    const outcomes = [none("a", { error: "Failed to fetch" })];
    expect(describeOutcomes(outcomes)).toMatch(/нет связи/i);
    expect(describeOutcomes(outcomes)).toContain("повторится сам");
  });

  it("удачный обмен — «Синхронизировано …», а не пустота", () => {
    const status = nextStatus(null, [{}], 1_000_000);
    expect(describeStatus(status, 1_000_000 + 2 * 60_000)).toBe(
      "Синхронизировано 2 минуты назад",
    );
  });

  it("до первого обмена так и сказано", () => {
    expect(describeStatus(null, 0)).toContain("ещё не проходил");
  });
});
