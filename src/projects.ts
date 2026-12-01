import { toCurrency, type Currency } from "./catalog.js";
import { fmt, getPiece } from "./search.js";

export interface ProjectItem {
  piece_id: string;
  qty: number;
  room?: string;
  note?: string;
  added_at: string;
}

export interface Project {
  id: string;
  name: string;
  kind: "project" | "wishlist";
  client?: string;
  budget?: number;
  currency: Currency;
  items: ProjectItem[];
  updated_at: string;
}

/**
 * In-memory store keyed by the signed-in user's id. The real platform keeps
 * projects in its own DB; the MCP layer only ever calls it as that user.
 */
const store = new Map<string, Map<string, Project>>();

function userProjects(userId: string) {
  let m = store.get(userId);
  if (!m) store.set(userId, (m = new Map()));
  return m;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "project";

export function listProjects(userId: string) {
  return [...userProjects(userId).values()].map((p) => ({
    id: p.id,
    name: p.name,
    kind: p.kind,
    client: p.client,
    items: p.items.reduce((n, i) => n + i.qty, 0),
    updated_at: p.updated_at,
  }));
}

/** Find by id or (case-insensitive) name. */
export function findProject(userId: string, ref: string) {
  const m = userProjects(userId);
  return m.get(ref) ?? [...m.values()].find((p) => p.name.toLowerCase() === ref.toLowerCase());
}

export function upsertProject(
  userId: string,
  ref: string,
  opts: { kind?: "project" | "wishlist"; client?: string; budget?: number; currency?: Currency } = {},
) {
  const existing = findProject(userId, ref);
  if (existing) {
    if (opts.budget !== undefined) existing.budget = opts.budget;
    if (opts.client) existing.client = opts.client;
    if (opts.currency) existing.currency = opts.currency;
    return { project: existing, created: false };
  }
  const m = userProjects(userId);
  let id = slug(ref);
  while (m.has(id)) id += "-2";
  const project: Project = {
    id,
    name: ref,
    kind: opts.kind ?? "project",
    client: opts.client,
    budget: opts.budget,
    currency: opts.currency ?? "USD",
    items: [],
    updated_at: new Date().toISOString(),
  };
  m.set(id, project);
  return { project, created: true };
}

export function touch(p: Project) {
  p.updated_at = new Date().toISOString();
}

/** Cost summary in the project's currency, plus the things a designer trips over. */
export function costSummary(p: Project) {
  const cur = p.currency;
  const warnings: string[] = [];
  let total = 0;
  let maxLead = 0;
  const byRoom = new Map<string, number>();

  const lines = p.items.map((i) => {
    const piece = getPiece(i.piece_id)!;
    const unit = toCurrency(piece.price, piece.currency, cur);
    const line = unit * i.qty;
    total += line;
    const room = i.room ?? "unassigned";
    byRoom.set(room, (byRoom.get(room) ?? 0) + line);
    if (piece.availability === "sold") warnings.push(`${piece.title} (${piece.id}) is sold — swap it.`);
    if (piece.availability === "on_hold") warnings.push(`${piece.title} (${piece.id}) is on hold for another buyer.`);
    if (piece.lead_time_weeks) maxLead = Math.max(maxLead, piece.lead_time_weeks);
    if (piece.currency !== cur) warnings.push(`${piece.title} is priced in ${piece.currency}; converted at demo rates.`);
    return {
      piece_id: piece.id,
      title: piece.title,
      room,
      qty: i.qty,
      unit_price: fmt(unit, cur),
      line_total: fmt(line, cur),
      availability: piece.availability,
      seller: piece.seller,
    };
  });

  return {
    project: { id: p.id, name: p.name, kind: p.kind, client: p.client },
    lines,
    by_room: Object.fromEntries([...byRoom].map(([r, v]) => [r, fmt(v, cur)])),
    total: fmt(total, cur),
    total_value: total,
    budget: p.budget !== undefined ? fmt(p.budget, cur) : null,
    remaining: p.budget !== undefined ? fmt(p.budget - total, cur) : null,
    over_budget: p.budget !== undefined && total > p.budget,
    longest_lead_time_weeks: maxLead || null,
    sellers: [...new Set(lines.map((l) => l.seller))].length,
    warnings: [...new Set(warnings)],
    note: "Excludes shipping, duties and tax.",
  };
}
