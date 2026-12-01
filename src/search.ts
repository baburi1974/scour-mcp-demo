import { CATALOG, toCurrency, type Availability, type Category, type Currency, type Piece } from "./catalog.js";

/** Words designers use for the same thing. Keeps the model from guessing enums. */
const CATEGORY_SYNONYMS: Record<string, Category> = {
  sideboard: "sideboard", credenza: "sideboard", buffet: "sideboard", "media console": "sideboard", cabinet: "sideboard",
  "dining table": "dining_table", table: "dining_table",
  "coffee table": "coffee_table", "cocktail table": "coffee_table",
  "side table": "side_table", "end table": "side_table",
  "dining chair": "dining_chair", chair: "dining_chair",
  "lounge chair": "lounge_chair", armchair: "lounge_chair",
  sofa: "sofa", couch: "sofa", settee: "sofa",
  bed: "bed", boxspring: "bed",
  shelving: "shelving", bookcase: "shelving", shelf: "shelving",
  desk: "desk", lamp: "lighting", pendant: "lighting", lighting: "lighting", rug: "rug", carpet: "rug",
};

export function normalizeCategory(input?: string): Category | undefined {
  if (!input) return undefined;
  const k = input.toLowerCase().replace(/_/g, " ").trim().replace(/s$/, "");
  return CATEGORY_SYNONYMS[k] ?? (CATALOG.some((p) => p.category === input) ? (input as Category) : undefined);
}

export interface SearchFilters {
  query?: string;
  category?: string;
  materials?: string[];
  max_width?: number;
  min_width?: number;
  max_depth?: number;
  max_height?: number;
  unit?: "cm" | "in";
  max_price?: number;
  min_price?: number;
  currency?: Currency;
  period?: string;
  style?: string;
  ships_to?: string;
  seller?: string;
  availability?: Availability[];
  include_sold?: boolean;
  sort?: "relevance" | "price_asc" | "price_desc" | "width_desc";
}

type Check = { key: string; ok: boolean; why?: string };

function toCm(v: number | undefined, unit: "cm" | "in" = "cm") {
  return v === undefined ? undefined : unit === "in" ? Math.round(v * 2.54) : v;
}

const has = (hay: string[], needle: string) =>
  hay.some((h) => h.toLowerCase().includes(needle.toLowerCase()));

/** Evaluate every constraint separately so we can explain near misses. */
function evaluate(p: Piece, f: SearchFilters): Check[] {
  const cur = f.currency ?? "USD";
  const price = toCurrency(p.price, p.currency, cur);
  const u = f.unit ?? "cm";
  const maxW = toCm(f.max_width, u), minW = toCm(f.min_width, u), maxD = toCm(f.max_depth, u), maxH = toCm(f.max_height, u);
  const cat = normalizeCategory(f.category);
  const checks: Check[] = [];

  if (cat) checks.push({ key: "category", ok: p.category === cat, why: `is a ${p.category.replace("_", " ")}` });
  for (const m of f.materials ?? []) checks.push({ key: `material:${m}`, ok: has(p.materials, m), why: `no ${m} (it's ${p.materials.join(", ")})` });
  if (maxW !== undefined) checks.push({ key: "max_width", ok: p.width_cm <= maxW, why: `${p.width_cm} cm wide, ${p.width_cm - maxW} cm over` });
  if (minW !== undefined) checks.push({ key: "min_width", ok: p.width_cm >= minW, why: `${p.width_cm} cm wide, ${minW - p.width_cm} cm short` });
  if (maxD !== undefined) checks.push({ key: "max_depth", ok: p.depth_cm <= maxD, why: `${p.depth_cm} cm deep, ${p.depth_cm - maxD} cm over` });
  if (maxH !== undefined) checks.push({ key: "max_height", ok: p.height_cm <= maxH, why: `${p.height_cm} cm high, ${p.height_cm - maxH} cm over` });
  if (f.max_price !== undefined) checks.push({ key: "max_price", ok: price <= f.max_price, why: `${fmt(price, cur)}, ${fmt(price - f.max_price, cur)} over budget` });
  if (f.min_price !== undefined) checks.push({ key: "min_price", ok: price >= f.min_price, why: `${fmt(price, cur)}, under the minimum` });
  if (f.period) checks.push({ key: "period", ok: p.period.toLowerCase().includes(f.period.toLowerCase()), why: `period is ${p.period}` });
  if (f.style) checks.push({ key: "style", ok: has(p.style, f.style), why: `style is ${p.style.join(", ")}` });
  if (f.ships_to) {
    const c = f.ships_to.toUpperCase();
    const eu = ["DE", "FR", "IT", "ES", "PT", "NL", "AT", "BE"].includes(c);
    checks.push({ key: "ships_to", ok: p.ships_to.includes(c) || (eu && p.ships_to.includes("EU")), why: `ships only to ${p.ships_to.join(", ")}` });
  }
  if (f.seller) checks.push({ key: "seller", ok: p.seller.toLowerCase().includes(f.seller.toLowerCase()), why: `sold by ${p.seller}` });
  const allowed = f.availability ?? (f.include_sold ? undefined : ["in_stock", "made_to_order", "on_hold"]);
  if (allowed) checks.push({ key: "availability", ok: allowed.includes(p.availability), why: `status is ${p.availability}` });
  return checks;
}

function textScore(p: Piece, q?: string): number {
  if (!q) return 0;
  const hay = [p.title, p.maker, p.description, p.period, ...p.materials, ...p.style, p.category].join(" ").toLowerCase();
  return q.toLowerCase().split(/\W+/).filter((t) => t.length > 2 && hay.includes(t)).length;
}

export const fmt = (n: number, c: Currency) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);

/** Compact, LLM-sized card for list results. */
export function summarize(p: Piece, f: SearchFilters, baseUrl: string) {
  const cur = f.currency ?? "USD";
  const converted = toCurrency(p.price, p.currency, cur);
  const notes: string[] = [];
  const maxW = toCm(f.max_width, f.unit);
  if (maxW !== undefined) notes.push(`${maxW - p.width_cm} cm under width limit`);
  if (f.max_price !== undefined) notes.push(`${fmt(f.max_price - converted, cur)} under budget`);
  if (p.availability === "made_to_order") notes.push(`made to order, ~${p.lead_time_weeks} weeks`);
  return {
    id: p.id,
    title: p.title,
    maker: p.maker,
    seller: `${p.seller} (${p.seller_type})`,
    materials: p.materials,
    period: p.period,
    dimensions_cm: `${p.width_cm} W × ${p.depth_cm} D × ${p.height_cm} H`,
    price: p.currency === cur ? fmt(p.price, cur) : `${fmt(p.price, p.currency)} (≈ ${fmt(converted, cur)})`,
    price_value: converted,
    availability: p.availability,
    location: `${p.location.city}, ${p.location.country}`,
    image_url: `${baseUrl}/images/${p.id}.svg`,
    fit_notes: notes,
  };
}

export function search(f: SearchFilters, baseUrl: string, limit = 6, offset = 0) {
  const scored = CATALOG.map((p) => ({ p, checks: evaluate(p, f), score: textScore(p, f.query) }));
  let hits = scored.filter((s) => s.checks.every((c) => c.ok));
  // Free text is a hard filter only when no structured filters were given;
  // otherwise it just ranks.
  const structured = (scored[0]?.checks.length ?? 0) > 1;
  if (f.query && !structured) hits = hits.filter((h) => h.score > 0);

  const cur = f.currency ?? "USD";
  const price = (p: Piece) => toCurrency(p.price, p.currency, cur);
  const sort = f.sort ?? "relevance";
  hits.sort((a, b) =>
    sort === "price_asc" ? price(a.p) - price(b.p)
    : sort === "price_desc" ? price(b.p) - price(a.p)
    : sort === "width_desc" ? b.p.width_cm - a.p.width_cm
    : b.score - a.score || price(a.p) - price(b.p),
  );

  const page = hits.slice(offset, offset + limit).map((h) => summarize(h.p, f, baseUrl));

  // Near misses: pieces failing exactly one constraint. Lets the assistant say
  // "nothing fits, but this one is 5 cm too wide" instead of a dead end.
  const near_misses = scored
    .filter((s) => s.checks.filter((c) => !c.ok).length === 1)
    .filter((s) => !s.checks.some((c) => !c.ok && (c.key === "category" || c.key === "availability")))
    .slice(0, 3)
    .map((s) => ({ id: s.p.id, title: s.p.title, misses: s.checks.find((c) => !c.ok)!.why }));

  return {
    total: hits.length,
    results: page,
    next_cursor: offset + limit < hits.length ? String(offset + limit) : null,
    near_misses: page.length < 3 ? near_misses : [],
    currency: cur,
  };
}

export function getPiece(id: string) {
  return CATALOG.find((p) => p.id === id);
}
