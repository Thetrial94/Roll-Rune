import { describe, it, expect } from "vitest";
import { hashPassword, checkPassword, isHashed } from "@/lib/passwords";

describe("пароли", () => {
  it("хеш не совпадает с исходным паролем", async () => {
    const hash = await hashPassword("parol12345");
    expect(hash).not.toBe("parol12345");
    expect(isHashed(hash)).toBe(true);
  });

  it("верный пароль проходит проверку", async () => {
    const hash = await hashPassword("parol12345");
    const result = await checkPassword("parol12345", hash);
    expect(result.ok).toBe(true);
    expect(result.needsUpgrade).toBe(false);
  });

  it("неверный пароль не проходит", async () => {
    const hash = await hashPassword("parol12345");
    expect((await checkPassword("другой", hash)).ok).toBe(false);
  });

  it("два хеша одного пароля различаются", async () => {
    const a = await hashPassword("parol12345");
    const b = await hashPassword("parol12345");
    expect(a).not.toBe(b);
  });

  it("старая незахешированная запись пускает и просит обновления", async () => {
    const result = await checkPassword("rollandrune", "rollandrune");
    expect(result.ok).toBe(true);
    expect(result.needsUpgrade).toBe(true);
  });

  it("неверный пароль к старой записи не проходит", async () => {
    const result = await checkPassword("нет", "rollandrune");
    expect(result.ok).toBe(false);
    expect(result.needsUpgrade).toBe(false);
  });

  it("пустое хранимое значение никого не пускает", async () => {
    expect((await checkPassword("", "")).ok).toBe(false);
  });

  it("обычная строка хешем не считается", () => {
    expect(isHashed("rollandrune")).toBe(false);
    expect(isHashed("$2b$10$" + "x".repeat(53))).toBe(true);
  });
});
