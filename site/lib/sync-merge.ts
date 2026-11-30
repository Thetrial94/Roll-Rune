/** Three-way merge for the documented GM/map formats. Unknown arrays stay atomic. */
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Value = Json | undefined;
type ObjectValue = { [key: string]: Json };
export type ConflictChoice = "local" | "remote";
export interface FieldConflict {
  path: string;
  label: string;
  kind: "value" | "delete-edit" | "no-base";
  local: string;
  remote: string;
}
export interface MergeResult { value: string; conflicts: FieldConflict[] }
type Schema = "gm" | "campaign" | "member" | "note" | "encounter" | "maps" | "map" | "token" | "row";
interface Context { choice: ConflictChoice; conflicts: FieldConflict[] }

const object = (value: Value): value is ObjectValue => value !== null && typeof value === "object" && !Array.isArray(value);
const own = (value: ObjectValue, key: string): Value => Object.hasOwn(value, key) ? value[key] : undefined;
function equal(a: Value, b: Value): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value, i) => equal(value, b[i]));
  if (object(a) && object(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]));
  }
  return false;
}
const labels: Record<string, string> = {
  campaigns: "Кампании", members: "Участники", notes: "Заметки", encounters: "Столкновения",
  maps: "Карты", tokens: "Фишки", name: "Название", title: "Заголовок", body: "Текст",
  summary: "Описание", characterName: "Персонаж", playerName: "Игрок", hp: "ОЗ", hpMax: "Максимум ОЗ",
  position: "Позиция", geometry: "Размер и этажи карты", advancement: "Уровень и опыт партии",
  vitality: "ОЗ и состояние", encounterRules: "Состав и расчёт столкновения",
  background: "Подложка", levels: "Этажи", entries: "Состав столкновения", archived: "Архив",
  activeCampaignId: "Выбранная кампания", currentId: "Выбранная карта",
};
function preview(value: Value): string {
  if (value === undefined) return "Удалено";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 240 ? `${text.slice(0, 237)}…` : text;
}
function conflict(ctx: Context, path: string, label: string, local: Value, remote: Value, kind: FieldConflict["kind"] = "value"): Value {
  ctx.conflicts.push({ path, label, kind, local: preview(local), remote: preview(remote) });
  return ctx.choice === "local" ? local : remote;
}
function atomic(base: Value, local: Value, remote: Value, ctx: Context, path: string, label: string): Value {
  if (equal(local, remote)) return local;
  if (equal(local, base)) return remote;
  if (equal(remote, base)) return local;
  return conflict(ctx, path, label, local, remote,
    local === undefined || remote === undefined ? "delete-edit" : "value");
}
const lists: Partial<Record<Schema, Record<string, Schema>>> = {
  gm: { campaigns: "campaign" },
  campaign: { members: "member", notes: "note", encounters: "encounter" },
  maps: { maps: "map" },
  map: { tokens: "token" },
};
const groups: Partial<Record<Schema, Record<string, string[]>>> = {
  campaign: { advancement: ["progression", "partyLevel", "xp"] },
  encounter: { encounterRules: ["entries", "partyLevel", "partySize", "difficulty", "totalXp"] },
  map: { geometry: ["cols", "rows", "levels", "level"] },
  token: { position: ["x", "y", "level", "size"], vitality: ["hp", "hpMax", "dead"] },
};
function groupValue(value: ObjectValue, keys: string[]): ObjectValue {
  return Object.fromEntries(keys.filter((key) => Object.hasOwn(value, key)).map((key) => [key, value[key]]));
}
function keyedArray(base: Value, local: Value, remote: Value, schema: Schema, ctx: Context, path: string, label: string): Value {
  if (equal(local, remote) || equal(local, base) || equal(remote, base)) return atomic(base, local, remote, ctx, path, label);
  const valid = (value: Value): value is ObjectValue[] => Array.isArray(value) &&
    value.every((row) => object(row) && typeof row.id === "string" && row.id.length > 0) &&
    new Set(value.map((row) => (row as ObjectValue).id)).size === value.length;
  if (!valid(base) || !valid(local) || !valid(remote)) return conflict(ctx, path, label, local, remote);
  const was = new Map(base.map((row) => [String(row.id), row]));
  const ours = new Map(local.map((row) => [String(row.id), row]));
  const theirs = new Map(remote.map((row) => [String(row.id), row]));
  const output: Json[] = [];
  // Preserve local presentation order; independent remote additions append.
  for (const id of new Set([...ours.keys(), ...theirs.keys()])) {
    const a = ours.get(id); const b = theirs.get(id); const before = was.get(id);
    const name = a?.name ?? a?.title ?? a?.characterName ?? b?.name ?? b?.title ?? b?.characterName ?? id;
    const next = mergeObject(before, a, b, schema, ctx, `${path}/${encodeURIComponent(id)}`, `${label} / ${String(name)}`);
    if (next !== undefined) output.push(next);
  }
  return output;
}
function mergeObject(base: Value, local: Value, remote: Value, schema: Schema, ctx: Context, path: string, label: string): Value {
  if (equal(local, remote) || equal(local, base) || equal(remote, base)) return atomic(base, local, remote, ctx, path, label);
  if (!object(base) || !object(local) || !object(remote)) {
    return conflict(ctx, path, label, local, remote,
      local === undefined || remote === undefined ? "delete-edit" : base === undefined ? "no-base" : "value");
  }
  // Resizing/restructuring a map concurrently with token changes needs a whole
  // map decision; combining them can put tokens on a deleted floor/outside it.
  if (schema === "map") {
    const geometry = ["cols", "rows", "levels"];
    const ourGeometry = !equal(groupValue(base, geometry), groupValue(local, geometry));
    const theirGeometry = !equal(groupValue(base, geometry), groupValue(remote, geometry));
    if ((ourGeometry && !equal(base.tokens, remote.tokens)) || (theirGeometry && !equal(base.tokens, local.tokens))) {
      return conflict(ctx, `${path}/geometry`, `${label} / Размер, этажи и фишки`, local, remote);
    }
  }
  const output: ObjectValue = Object.create(null);
  const grouped = new Set<string>();
  for (const [group, keys] of Object.entries(groups[schema] ?? {})) {
    keys.forEach((key) => grouped.add(key));
    const merged = atomic(groupValue(base, keys), groupValue(local, keys), groupValue(remote, keys), ctx,
      `${path}/${group}`, `${label} / ${labels[group]}`);
    if (object(merged)) Object.assign(output, merged);
  }
  for (const key of new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)])) {
    if (grouped.has(key)) continue;
    if (key === "updatedAt") {
      const a = typeof local[key] === "string" ? local[key] : "";
      const b = typeof remote[key] === "string" ? remote[key] : "";
      if (a || b) output[key] = a > b ? a : b;
      continue;
    }
    const schemaLists = lists[schema];
    const nested = schemaLists && Object.hasOwn(schemaLists, key) ? schemaLists[key] : undefined;
    const next = nested
      ? keyedArray(own(base, key), own(local, key), own(remote, key), nested, ctx, `${path}/${key}`, `${label} / ${labels[key] ?? key}`)
      : atomic(own(base, key), own(local, key), own(remote, key), ctx, `${path}/${key}`, `${label} / ${Object.hasOwn(labels, key) ? labels[key] : key}`);
    if (next !== undefined) output[key] = next;
  }
  return output;
}

const ROW_KEYS = new Set(["pfc-db:characters", "pfc-db:inventory", "pfc-db:notes", "pfc-db:character_history", "pfc-db:equipment"]);
/** Without a common base, only identical documents can be accepted automatically. */
export function mergeSyncDocument(key: string, base: string | null, local: string, remote: string, choice: ConflictChoice = "local"): MergeResult {
  const ctx: Context = { choice, conflicts: [] };
  if (local === remote || base === remote) return { value: local, conflicts: [] };
  if (base === local) return { value: remote, conflicts: [] };
  try {
    const ours = JSON.parse(local) as Json;
    const theirs = JSON.parse(remote) as Json;
    if (equal(ours, theirs)) return { value: local, conflicts: [] };
    if (base === null) {
      conflict(ctx, "/", "Документ без общей сохранённой версии", ours, theirs, "no-base");
      return { value: choice === "local" ? local : remote, conflicts: ctx.conflicts };
    }
    const before = JSON.parse(base) as Json;
    let value: Value;
    if (key === "rnr-gm" || key === "rnr-maps") {
      value = mergeObject(before, ours, theirs, key === "rnr-gm" ? "gm" : "maps", ctx, "", key === "rnr-gm" ? "Мастер" : "Карты");
    } else if (ROW_KEYS.has(key) && object(before) && object(ours) && object(theirs)) {
      const rows: ObjectValue = Object.create(null);
      for (const id of new Set([...Object.keys(before), ...Object.keys(ours), ...Object.keys(theirs)])) {
        const merged = mergeObject(own(before, id), own(ours, id), own(theirs, id), "row", ctx, `/${encodeURIComponent(id)}`, `Запись ${id}`);
        if (merged !== undefined) rows[id] = merged;
      }
      value = rows;
    } else {
      value = atomic(before, ours, theirs, ctx, "/", "Документ");
    }
    // Keep selections valid after an independently removed campaign/map.
    if (object(value)) {
      const [arrayKey, selectedKey] = key === "rnr-gm" ? ["campaigns", "activeCampaignId"] : ["maps", "currentId"];
      const entries = value[arrayKey];
      if ((key === "rnr-gm" || key === "rnr-maps") && Array.isArray(entries) &&
          value[selectedKey] !== null && !entries.some((entry) => object(entry) && entry.id === value[selectedKey])) value[selectedKey] = null;
    }
    return { value: JSON.stringify(value), conflicts: ctx.conflicts };
  } catch {
    conflict(ctx, "/", "Документ с неизвестным форматом", local, remote);
    return { value: choice === "local" ? local : remote, conflicts: ctx.conflicts };
  }
}
