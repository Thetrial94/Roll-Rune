/**
 * Пароли.
 *
 * В офлайн-режиме пароль лежал в хранилище как есть: база живёт на устройстве
 * игрока, и защищать её от него самого смысла нет. С появлением сервера так
 * нельзя — пароль хранится только хешем.
 *
 * Старые записи не ломаем: если в поле лежит не хеш, а прежний открытый
 * пароль, вход по нему сработает один раз, и запись тут же обновится на хеш.
 */

import bcrypt from "bcryptjs";

const ROUNDS = 10;

/** Похоже ли значение на хеш bcrypt: «$2a$», «$2b$» или «$2y$». */
export function isHashed(value: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(value);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, ROUNDS);
}

export interface PasswordCheck {
  ok: boolean;
  /** Пароль совпал со старой незахешированной записью — её надо обновить. */
  needsUpgrade: boolean;
}

export async function checkPassword(
  password: string,
  stored: string,
): Promise<PasswordCheck> {
  if (!stored) return { ok: false, needsUpgrade: false };
  if (isHashed(stored)) {
    return { ok: await bcrypt.compare(password, stored), needsUpgrade: false };
  }
  const ok = stored === password;
  return { ok, needsUpgrade: ok };
}
