import { describe, expect, it } from "vitest";
import { mergeSyncDocument } from "./sync-merge";

const json = JSON.stringify;
const campaign = (id: string, patch = {}) => ({ id, name: id, summary: "", members: [], notes: [], encounters: [], updatedAt: "2026-01-01", ...patch });
const gm = (...campaigns: ReturnType<typeof campaign>[]) => ({ campaigns, activeCampaignId: campaigns[0]?.id ?? null });
const token = (id: string, patch = {}) => ({ id, name: id, x: 0, y: 0, level: 0, hp: 10, ...patch });
const map = (patch = {}) => ({ id: "map", name: "map", cols: 20, rows: 15, levels: [{ name: "Этаж 1", terrain: {} }], tokens: [token("a"), token("b")], ...patch });
const maps = (value: ReturnType<typeof map>) => ({ maps: [value], currentId: "map" });

describe("schema-specific three-way merge", () => {
  it("keeps independent campaigns and fields without comparing device clocks", () => {
    const before = gm(campaign("a"), campaign("b"));
    const local = gm(campaign("a", { name: "local name" }), campaign("b"));
    const remote = gm(campaign("a", { summary: "remote summary" }), campaign("b", { name: "remote b" }));
    const result = mergeSyncDocument("rnr-gm", json(before), json(local), json(remote));
    expect(result.conflicts).toEqual([]);
    const out = JSON.parse(result.value);
    expect(out.campaigns[0]).toMatchObject({ name: "local name", summary: "remote summary" });
    expect(out.campaigns[1].name).toBe("remote b");
  });
  it("merges notes by id and reports competing edits of one text field", () => {
    const note = { id: "n", title: "before", body: "before", updatedAt: "2026-01-01" };
    const before = gm(campaign("a", { notes: [note] }));
    const local = gm(campaign("a", { notes: [{ ...note, title: "local", body: "local text" }] }));
    const remote = gm(campaign("a", { notes: [{ ...note, body: "remote text" }, { ...note, id: "new" }] }));
    const result = mergeSyncDocument("rnr-gm", json(before), json(local), json(remote), "remote");
    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0].path).toBe("/campaigns/a/notes/n/body");
    expect(JSON.parse(result.value).campaigns[0].notes).toEqual([
      { ...note, title: "local", body: "remote text" }, { ...note, id: "new" },
    ]);
  });
  it("does not silently delete a concurrently edited campaign", () => {
    const before = gm(campaign("a"));
    const local = gm();
    const remote = gm(campaign("a", { name: "edited" }));
    const result = mergeSyncDocument("rnr-gm", json(before), json(local), json(remote), "remote");
    expect(result.conflicts.some((conflict) => conflict.kind === "delete-edit")).toBe(true);
    expect(JSON.parse(result.value).campaigns).toHaveLength(1);
    const deleted = mergeSyncDocument("rnr-gm", json(before), json(local), json(before));
    expect(deleted.conflicts).toEqual([]);
    expect(JSON.parse(deleted.value).campaigns).toHaveLength(0);
  });
  it("requires a choice when no common document was recorded", () => {
    const result = mergeSyncDocument("rnr-gm", null, json(gm(campaign("local"))), json(gm(campaign("remote"))));
    expect(result.conflicts[0].kind).toBe("no-base");
    expect(JSON.parse(result.value).campaigns).toHaveLength(1);
  });
  it("keeps different token edits but treats coordinates as one position", () => {
    const before = maps(map());
    const local = maps(map({ tokens: [token("a", { x: 2 }), token("b")] }));
    const remote = maps(map({ tokens: [token("a", { hp: 7 }), token("b", { hp: 5 })] }));
    const independent = mergeSyncDocument("rnr-maps", json(before), json(local), json(remote));
    expect(independent.conflicts).toEqual([]);
    expect(JSON.parse(independent.value).maps[0].tokens[0]).toMatchObject({ x: 2, hp: 7 });
    const competing = mergeSyncDocument("rnr-maps", json(before), json(local), json(maps(map({ tokens: [token("a", { y: 3 }), token("b")] }))));
    expect(competing.conflicts[0].path).toContain("/position");
  });
  it("never pairs anonymous floors by array index", () => {
    const before = maps(map());
    const local = maps(map({ levels: [{ name: "Подвал" }, { name: "Этаж 1" }] }));
    const remote = maps(map({ levels: [{ name: "Этаж 1", terrain: { "1,1": "wall" } }] }));
    expect(mergeSyncDocument("rnr-maps", json(before), json(local), json(remote)).conflicts[0].path).toContain("geometry");
  });
  it("requires a whole-map decision when resize competes with moving a token", () => {
    const before = maps(map());
    const local = maps(map({ cols: 5 }));
    const remote = maps(map({ tokens: [token("a", { x: 10 }), token("b")] }));
    expect(mergeSyncDocument("rnr-maps", json(before), json(local), json(remote)).conflicts).toHaveLength(1);
  });
  it("merges independent database rows and fields, but keeps edit/delete conflicts explicit", () => {
    const before = { a: { name: "A", hp: 10 }, b: { name: "B" } };
    const local = { a: { name: "A new", hp: 10 } };
    const remote = { a: { name: "A", hp: 5 }, b: { name: "B edited" } };
    const result = mergeSyncDocument("pfc-db:characters", json(before), json(local), json(remote));
    expect(JSON.parse(result.value).a).toEqual({ name: "A new", hp: 5 });
    expect(result.conflicts).toEqual([expect.objectContaining({ path: "/b", kind: "delete-edit" })]);
  });
  it("keeps opaque documents and unsupported arrays atomic", () => {
    const before = { list: [1, 2] };
    const local = { list: [1, 2, 3] };
    const remote = { list: [0, 1, 2] };
    expect(mergeSyncDocument("rnr-battles", json(before), json(local), json(remote)).conflicts).toHaveLength(1);
  });
  it("preserves reserved object keys as data instead of inherited prototypes", () => {
    const result = mergeSyncDocument("pfc-db:notes", "{}", '{"__proto__":{"body":"local"}}', '{"constructor":{"body":"remote"}}');
    expect(result.conflicts).toEqual([]);
    expect(Object.keys(JSON.parse(result.value))).toEqual(["__proto__", "constructor"]);
    expect(({} as Record<string, unknown>).body).toBeUndefined();
  });
  it("treats a concurrently added record with the same id as an explicit conflict", () => {
    const result = mergeSyncDocument("rnr-gm", json(gm()), json(gm(campaign("a"))), json(gm(campaign("a", { name: "other" }))));
    expect(result.conflicts.some((conflict) => conflict.kind === "no-base")).toBe(true);
  });
  it("keeps encounter calculations together with their entries", () => {
    const encounter = { id: "e", name: "E", entries: ["before"], totalXp: 40, difficulty: "low", partyLevel: 1, partySize: 4 };
    const before = gm(campaign("a", { encounters: [encounter] }));
    const local = gm(campaign("a", { encounters: [{ ...encounter, entries: ["local"], totalXp: 80 }] }));
    const remote = gm(campaign("a", { encounters: [{ ...encounter, partySize: 5 }] }));
    const result = mergeSyncDocument("rnr-gm", json(before), json(local), json(remote));
    expect(result.conflicts[0].path).toContain("encounterRules");
  });
  it("keeps HP and max HP together instead of creating impossible health", () => {
    const before = maps(map({ tokens: [token("a", { hpMax: 10 })] }));
    const local = maps(map({ tokens: [token("a", { hp: 15, hpMax: 20 })] }));
    const remote = maps(map({ tokens: [token("a", { hp: 5, hpMax: 10 })] }));
    expect(mergeSyncDocument("rnr-maps", json(before), json(local), json(remote)).conflicts[0].path).toContain("vitality");
  });
});
