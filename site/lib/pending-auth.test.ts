import { afterEach, describe, expect, it, vi } from "vitest";
import { PutCommand, ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { routeRequest, type ApiRequestContext, type ApiSession } from "./api-core";
import { docClient, rawDocClient } from "./db";
import { TableName } from "./schema";
import {
  AccountDeletionPendingError, createUser, deleteUser, findOrCreateYandexUser,
  getUserById, updateUserPassword, updateUserResetToken, type User,
} from "./models";
import { sendMail } from "./mailer";
import { checkPassword } from "./passwords";

vi.mock("./mailer", async (original) => ({
  ...await original<typeof import("./mailer")>(), sendMail: vi.fn(async () => ({ sent: true })),
}));
const password = "known-password";
const sessionOf = (user: User): ApiSession => ({ userId: user.id, email: user.email, authVersion: user.authVersion });
const context = (session: ApiSession | null = null): ApiRequestContext => ({ session, offline: false, setSession: vi.fn() });
const call = (path: string, body: unknown, ctx = context(), method = "POST") => routeRequest(method, new URL(`http://test${path}`), body, ctx);
async function pendingUser() {
  const user = await createUser({ email: `${crypto.randomUUID()}@pending.test`, passwordHash: password });
  await rawDocClient.send(new UpdateCommand({
    TableName: TableName.USERS, Key: { id: user.id },
    UpdateExpression: "set deletionPending = :job, resetToken = :token, resetTokenExpiry = :expiry",
    ExpressionAttributeValues: { ":job": "cleanup-job", ":token": `reset-${user.id}`, ":expiry": "2099-01-01T00:00:00.000Z" },
  }));
  return (await getUserById(user.id))!;
}
afterEach(() => vi.restoreAllMocks());

describe("authentication during durable account deletion", () => {
  it.each(["login", "token"])("does not issue %s or upgrade passwords for a pending account", async (route) => {
    const user = await pendingUser();
    const ctx = context();
    const result = await call(`/api/auth/${route}`, { email: user.email, password }, ctx);
    expect(result.status).toBe(409);
    expect(result.body).toEqual({ error: expect.stringContaining("Удаление аккаунта ещё не завершено") });
    expect(ctx.setSession).not.toHaveBeenCalled();
    expect(await getUserById(user.id)).toMatchObject({ passwordHash: password, authVersion: user.authVersion, deletionPending: "cleanup-job" });
  });
  it("keeps incorrect-password replies indistinguishable from ordinary failures", async () => {
    const user = await pendingUser();
    const result = await call("/api/auth/login", { email: user.email, password: "wrong-password" });
    expect(result.status).toBe(401);
  });
  it("does not register over a pending account", async () => {
    const user = await pendingUser();
    expect((await call("/api/auth/register", { email: user.email, password })).status).toBe(409);
    expect((await getUserById(user.id))?.deletionPending).toBe("cleanup-job");
  });
  it("does not expose pending emails or send reset mail through forgot-password", async () => {
    const user = await pendingUser();
    vi.mocked(sendMail).mockClear();
    const pending = await call("/api/auth/forgot-password", { email: user.email });
    const missing = await call("/api/auth/forgot-password", { email: "missing@pending.test" });
    expect(pending).toEqual(missing);
    expect(pending.status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
    expect((await getUserById(user.id))?.resetToken).toBe(user.resetToken);
  });
  it("keeps forgot-password generic when deletion starts just before storing its token", async () => {
    const user = await createUser({ email: `${crypto.randomUUID()}@pending.test`, passwordHash: password });
    const send = docClient.send.bind(docClient);
    vi.mocked(sendMail).mockClear();
    vi.spyOn(docClient, "send").mockImplementation(async (command) => {
      if (command instanceof UpdateCommand && command.input.Key?.id === user.id && command.input.UpdateExpression?.includes("resetTokenExpiry")) {
        await rawDocClient.send(new UpdateCommand({ TableName: TableName.USERS, Key: { id: user.id },
          UpdateExpression: "set deletionPending = :job", ExpressionAttributeValues: { ":job": "cleanup-job" } }));
      }
      return send(command);
    });
    const result = await call("/api/auth/forgot-password", { email: user.email });
    expect(result).toEqual(await call("/api/auth/forgot-password", { email: "missing@pending.test" }));
    expect(sendMail).not.toHaveBeenCalled();
    expect((await getUserById(user.id))?.resetToken).toBeUndefined();
  });
  it("rejects an already issued reset token without changing authVersion", async () => {
    const user = await pendingUser();
    const ctx = context();
    const result = await call("/api/auth/reset-password", { token: user.resetToken, password: "replacement-password" }, ctx);
    expect(result.status).toBe(409);
    expect(ctx.setSession).not.toHaveBeenCalled();
    expect((await getUserById(user.id))?.authVersion).toBe(user.authVersion);
  });
  it("does not change credentials when deletion starts during reset-password hashing", async () => {
    const user = await createUser({ email: `${crypto.randomUUID()}@pending.test`, passwordHash: password });
    const token = `reset-${user.id}`;
    await updateUserResetToken(user.id, token, "2099-01-01T00:00:00.000Z");
    const send = docClient.send.bind(docClient);
    vi.spyOn(docClient, "send").mockImplementation(async (command) => {
      if (command instanceof UpdateCommand && command.input.Key?.id === user.id && command.input.UpdateExpression?.includes("passwordHash")) {
        await rawDocClient.send(new UpdateCommand({ TableName: TableName.USERS, Key: { id: user.id },
          UpdateExpression: "set deletionPending = :job", ExpressionAttributeValues: { ":job": "cleanup-job" } }));
      }
      return send(command);
    });
    const ctx = context();
    expect((await call("/api/auth/reset-password", { token, password: "replacement-password" }, ctx)).status).toBe(409);
    expect(ctx.setSession).not.toHaveBeenCalled();
    expect(await getUserById(user.id)).toMatchObject({ passwordHash: password, authVersion: user.authVersion });
  });
  it("rejects a stale reset-token scan when the current user row has a different token", async () => {
    const user = await createUser({ email: `${crypto.randomUUID()}@pending.test`, passwordHash: password });
    await updateUserResetToken(user.id, "current-reset-token", "2099-01-01T00:00:00.000Z");
    const send = docClient.send.bind(docClient);
    vi.spyOn(docClient, "send").mockImplementation(async (command) => {
      if (command instanceof ScanCommand && command.input.TableName === TableName.USERS && command.input.FilterExpression === "resetToken = :token") {
        return { Items: [{ ...user, resetToken: "stale-reset-token", resetTokenExpiry: "2099-01-01T00:00:00.000Z" }] };
      }
      return send(command);
    });
    const ctx = context();
    expect((await call("/api/auth/reset-password", { token: "stale-reset-token", password: "replacement-password" }, ctx)).status).toBe(400);
    expect(ctx.setSession).not.toHaveBeenCalled();
    expect(await getUserById(user.id)).toMatchObject({ passwordHash: password, resetToken: "current-reset-token", authVersion: user.authVersion });
  });
  it("consumes a reset token atomically when two requests reach the write together", async () => {
    const user = await createUser({ email: `${crypto.randomUUID()}@pending.test`, passwordHash: password });
    const token = `reset-${user.id}`;
    await updateUserResetToken(user.id, token, "2099-01-01T00:00:00.000Z");
    const send = docClient.send.bind(docClient);
    let arrived = 0;
    let release!: () => void;
    const both = new Promise<void>((resolve) => { release = resolve; });
    vi.spyOn(docClient, "send").mockImplementation(async (command) => {
      if (command instanceof UpdateCommand && command.input.Key?.id === user.id && command.input.UpdateExpression?.includes("passwordHash")) {
        if (++arrived === 2) release();
        await both;
      }
      return send(command);
    });
    const passwords = ["first-replacement", "second-replacement"];
    const results = await Promise.all(passwords.map((next) => call("/api/auth/reset-password", { token, password: next })));
    expect(results.map((result) => result.status).sort()).toEqual([200, 400]);
    expect(arrived).toBe(2);
    const current = (await getUserById(user.id))!;
    expect(current.resetToken).toBeNull();
    expect(current.authVersion).not.toBe(user.authVersion);
    const winner = results.findIndex((result) => result.status === 200);
    expect((await checkPassword(passwords[winner], current.passwordHash)).ok).toBe(true);
    expect((await checkPassword(passwords[1 - winner], current.passwordHash)).ok).toBe(false);
  });
  it.each(["me", "change-password", "logout"])("does not allow existing session access to %s", async (route) => {
    const user = await pendingUser();
    const ctx = context(sessionOf(user));
    const result = await call(`/api/auth/${route}`, { currentPassword: password, newPassword: "replacement-password" }, ctx, route === "me" ? "GET" : "POST");
    expect(result.status).toBe(409);
    expect(ctx.setSession).not.toHaveBeenCalled();
  });
  it("blocks direct core calls to ordinary data routes for a pending session", async () => {
    const user = await pendingUser();
    const ctx = context(sessionOf(user));
    expect((await call("/api/notes", null, ctx, "GET")).status).toBe(409);
    expect((await call("/api/notes", { title: "must not be saved", text: "private" }, ctx)).status).toBe(409);
  });
  it("atomically blocks password/reset updates for pending and already removed records", async () => {
    const user = await pendingUser();
    await expect(updateUserPassword(user.id, "new-hash")).rejects.toBeInstanceOf(AccountDeletionPendingError);
    await expect(updateUserResetToken(user.id, "new-reset", "2099-01-01")).rejects.toBeInstanceOf(AccountDeletionPendingError);
    await deleteUser(user.id);
    await expect(updateUserPassword(user.id, "new-hash")).rejects.toBeInstanceOf(AccountDeletionPendingError);
    await expect(updateUserResetToken(user.id, "new-reset", "2099-01-01")).rejects.toBeInstanceOf(AccountDeletionPendingError);
    expect(await getUserById(user.id)).toBeNull();
  });
  it("does not link Yandex ID to a pending account", async () => {
    const user = await pendingUser();
    await expect(findOrCreateYandexUser({ id: "yandex-id", email: user.email })).rejects.toBeInstanceOf(AccountDeletionPendingError);
    expect((await getUserById(user.id))?.yandexId).toBeUndefined();
  });
  it("rejects OAuth linking if deletion starts between its read and write", async () => {
    const user = await createUser({ email: `${crypto.randomUUID()}@pending.test`, passwordHash: password });
    const send = docClient.send.bind(docClient);
    vi.spyOn(docClient, "send").mockImplementation(async (command) => {
      if (command instanceof UpdateCommand && command.input.UpdateExpression?.includes("yandexId")) {
        await rawDocClient.send(new UpdateCommand({ TableName: TableName.USERS, Key: { id: user.id },
          UpdateExpression: "set deletionPending = :job", ExpressionAttributeValues: { ":job": "cleanup-job" } }));
      }
      return send(command);
    });
    await expect(findOrCreateYandexUser({ id: "yandex-id", email: user.email })).rejects.toBeInstanceOf(AccountDeletionPendingError);
    expect((await getUserById(user.id))?.yandexId).toBeUndefined();
  });
  it("does not adopt a pending registration race winner for OAuth", async () => {
    const email = `${crypto.randomUUID()}@pending.test`;
    const send = docClient.send.bind(docClient);
    vi.spyOn(docClient, "send").mockImplementation(async (command) => {
      if (command instanceof PutCommand && command.input.TableName === TableName.USERS && command.input.Item?.email === email) {
        await rawDocClient.send(new PutCommand({ TableName: TableName.USERS,
          Item: { ...command.input.Item, deletionPending: "cleanup-job" } }));
      }
      return send(command);
    });
    await expect(findOrCreateYandexUser({ id: "yandex-id", email })).rejects.toBeInstanceOf(AccountDeletionPendingError);
  });
});
