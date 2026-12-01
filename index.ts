import { MCPServer, error, object } from "mcp-use";
import { github, oauthProxy } from "mcp-use/oauth";
import { z } from "zod";

import { CATALOG, toCurrency, type Currency } from "./src/catalog.js";
import { pieceSvg } from "./src/images.js";
import { singleInstanceStore } from "./src/oauth-store.js";
import { costSummary, findProject, listProjects, touch, upsertProject } from "./src/projects.js";
import { fmt, getPiece, normalizeCategory, search, summarize, type SearchFilters } from "./src/search.js";

/**
 * Sign-in: the server is its own OAuth 2.1 authorization server (dynamic
 * client registration + PKCE for Claude / ChatGPT) in front of GitHub as the
 * identity provider. Swap `github()` for the real platform's login later —
 * tools only ever see `ctx.auth.user`.
 * Without GitHub credentials (local dev) the server runs unauthenticated.
 */
const oauthEnabled = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

const baseConfig = {
  name: "scour-furniture",
  title: "scour — furniture & design sourcing (demo)",
  version: "0.1.0",
  description:
    "Search independent galleries, studios and makers for furniture by exact dimensions, material, maker, period, budget and stock, then build client projects with cost summaries. Demo on a mock catalog.",
  instructions: [
    "You help interior designers, salespeople and homeowners source furniture.",
    "Start from the user's goal: for a single piece use find_pieces; for a whole room or client brief use shortlist_for_brief.",
    "Dimensions are centimetres unless the user says inches (then pass unit='in'). Budgets are per piece in find_pieces and per room in shortlist_for_brief.",
    "Pass the user's currency. Prices from other currencies are converted at demo rates; say so when it matters.",
    "If results are empty, read near_misses and tell the user exactly which constraint to relax.",
    "Saving, comparing in a project and cost summaries act on the signed-in user's own projects.",
  ].join(" "),
  websiteUrl: "https://scour.design",
  icons: [{ src: "icon.svg", mimeType: "image/svg+xml", sizes: ["512x512"] }],
};

const server = oauthEnabled
  ? new MCPServer({
      ...baseConfig,
      oauth: oauthProxy({
          // Canonical public MCP URL (RFC 8707 resource); behind a proxy the
          // request host/scheme can't be trusted to build it.
          ...(process.env.MCP_PUBLIC_URL ? { resource: process.env.MCP_PUBLIC_URL } : {}),
          upstream: github({
            clientId: process.env.GITHUB_CLIENT_ID!,
            clientSecret: process.env.GITHUB_CLIENT_SECRET!,
            scopes: ["read:user"],
          }),
          secret: process.env.MCP_USE_OAUTH_SECRET,
          storage: singleInstanceStore(), // production: postgresStorage / redisStorage
          consent: { mode: "remember" },
        }),
      publicLandingPage: true,
    })
  : (new MCPServer(baseConfig) as unknown as MCPServer<any>);

type Ctx = { auth?: { user?: { subject?: string; profile?: Record<string, unknown> } }; request?: { url: string } };

const userId = (ctx: Ctx) => ctx.auth?.user?.subject ?? "local-dev";
const baseUrl = (ctx: Ctx) =>
  (process.env.MCP_PUBLIC_URL ? new URL(process.env.MCP_PUBLIC_URL).origin : undefined) ??
  (ctx.request ? new URL(ctx.request.url).origin : "http://localhost:3000");

/** Error result usable from view-bound tools (typed to satisfy the output schema). */
const viewError = (message: string) => ({ content: [{ type: "text" as const, text: message }], isError: true as const });

const currency = z.enum(["USD", "EUR", "GBP"]).default("USD").describe("Currency for budgets and returned prices.");

// ---------------------------------------------------------------- images
server.get("/images/:file", (c) => {
  const id = c.req.param("file").replace(/\.svg$/, "");
  const p = getPiece(id);
  if (!p) return c.text("not found", 404);
  return c.body(pieceSvg(p), 200, { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" });
});

// ---------------------------------------------------------------- find_pieces
const pieceCard = z.object({
  id: z.string(),
  title: z.string(),
  maker: z.string(),
  seller: z.string(),
  materials: z.array(z.string()),
  period: z.string(),
  dimensions_cm: z.string(),
  price: z.string(),
  price_value: z.number(),
  availability: z.string(),
  location: z.string(),
  image_url: z.string(),
  fit_notes: z.array(z.string()),
});

const findOutput = z.object({
  total: z.number().describe("Number of matching pieces"),
  results: z.array(pieceCard),
  next_cursor: z.string().nullable().describe("Pass back as cursor for more results"),
  near_misses: z.array(z.object({ id: z.string(), title: z.string(), misses: z.string() })).describe("Pieces failing exactly one constraint, with the reason"),
  currency: z.string(),
  applied_filters: z.record(z.string(), z.unknown()),
});

export const findPieces = server.tool(
  {
    name: "find_pieces",
    title: "Find furniture pieces",
    description:
      "Find specific furniture pieces across galleries, studios and makers. Use for requests like 'walnut sideboard under 180 cm wide for under $4,000'. All filters are optional and combine with AND. Returns compact cards (best matches first), a total, a cursor for more, and near_misses explaining what almost fit. Sold pieces are excluded unless include_sold is true.",
    inputSchema: z.object({
      query: z.string().optional().describe("Free-text description, e.g. 'danish mid-century with brass pulls'. Ranks results; use the structured filters for hard limits."),
      category: z.string().optional().describe("Piece type in plain words: sideboard, credenza, dining table, coffee table, sofa, lounge chair, bed, shelving, desk, lighting, rug…"),
      materials: z.array(z.string()).optional().describe("Every listed material must be present, e.g. ['walnut'] or ['oak','brass']"),
      max_width: z.number().positive().optional().describe("Maximum width (the long side facing the room)"),
      min_width: z.number().positive().optional(),
      max_depth: z.number().positive().optional(),
      max_height: z.number().positive().optional(),
      unit: z.enum(["cm", "in"]).default("cm").describe("Unit for the dimension filters"),
      max_price: z.number().positive().optional().describe("Maximum price per piece, in `currency`"),
      min_price: z.number().positive().optional(),
      currency,
      period: z.string().optional().describe("e.g. '1960s', '1970s', 'contemporary'"),
      style: z.string().optional().describe("e.g. 'mid-century', 'japandi', 'brutalist'"),
      ships_to: z.string().optional().describe("ISO country code the piece must ship to, e.g. 'US', 'DE'"),
      seller: z.string().optional().describe("Limit to one gallery/studio/maker — e.g. a salesperson's own inventory"),
      include_sold: z.boolean().default(false),
      sort: z.enum(["relevance", "price_asc", "price_desc", "width_desc"]).default("relevance"),
      limit: z.number().int().min(1).max(20).default(6),
      cursor: z.string().optional(),
    }),
    outputSchema: findOutput,
    view: { name: "piece-carousel", description: "Carousel of matching pieces with save buttons", prefersBorder: false },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  async (args, ctx) => {
    const { limit, cursor, ...f } = args;
    if (f.category && !normalizeCategory(f.category)) {
      return viewError(`Unknown category '${f.category}'. Try one of: sideboard, dining table, coffee table, side table, dining chair, lounge chair, sofa, bed, shelving, desk, lighting, rug — or leave it out and use query.`);
    }
    const res = search(f as SearchFilters, baseUrl(ctx as Ctx), limit, cursor ? Number(cursor) : 0);
    const applied = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== false));
    const data = { ...res, applied_filters: applied };

    const lines = res.results.map((r) => `- ${r.id} · ${r.title} — ${r.price}, ${r.dimensions_cm}, ${r.materials.join("/")}, ${r.availability}, ${r.location}`);
    let text = res.total
      ? `${res.total} match${res.total === 1 ? "" : "es"}${res.next_cursor ? ` (showing ${res.results.length})` : ""}:\n${lines.join("\n")}`
      : "No exact matches.";
    if (res.near_misses.length) text += `\nNear misses (one constraint off):\n${res.near_misses.map((n) => `- ${n.id} · ${n.title}: ${n.misses}`).join("\n")}`;
    return { content: [{ type: "text" as const, text }], structuredContent: data as z.infer<typeof findOutput> };
  },
);

// ---------------------------------------------------------------- get_piece_details
server.tool(
  {
    name: "get_piece_details",
    title: "Get piece details",
    description: "Full specs for one or more pieces: exact dimensions (cm and inches), materials, finish, maker, seller, origin, lead time, shipping regions and image URLs for mood boards or room visualisation.",
    inputSchema: z.object({
      piece_ids: z.array(z.string()).min(1).max(10).describe("Piece ids from find_pieces, e.g. ['sb-101']"),
      currency,
    }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  async ({ piece_ids, currency: cur }, ctx) => {
    const missing = piece_ids.filter((id) => !getPiece(id));
    if (missing.length === piece_ids.length) return error(`No piece found for ${missing.join(", ")}. Use ids from find_pieces.`);
    const base = baseUrl(ctx as Ctx);
    const pieces = piece_ids.map(getPiece).filter(Boolean).map((p) => ({
      ...p!,
      palette: undefined,
      dimensions_in: `${(p!.width_cm / 2.54).toFixed(1)}" W × ${(p!.depth_cm / 2.54).toFixed(1)}" D × ${(p!.height_cm / 2.54).toFixed(1)}" H`,
      price_display: fmt(p!.price, p!.currency),
      price_converted: fmt(toCurrency(p!.price, p!.currency, cur as Currency), cur as Currency),
      images: [{ url: `${base}/images/${p!.id}.svg`, kind: "front", width: 600, height: 400 }],
    }));
    return object({ pieces, not_found: missing });
  },
);

// ---------------------------------------------------------------- compare_pieces
server.tool(
  {
    name: "compare_pieces",
    title: "Compare pieces",
    description: "Side-by-side comparison of 2–5 pieces on price, size, material, period, availability and lead time, with the cheapest, smallest and fastest called out. Use before the user decides between options or swaps one in a project.",
    inputSchema: z.object({ piece_ids: z.array(z.string()).min(2).max(5), currency }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  async ({ piece_ids, currency: cur }, ctx) => {
    const ps = piece_ids.map(getPiece);
    const bad = piece_ids.filter((_, i) => !ps[i]);
    if (bad.length) return error(`Unknown piece id(s): ${bad.join(", ")}`);
    const rows = ps.map((p) => summarize(p!, { currency: cur as Currency }, baseUrl(ctx as Ctx)));
    const by = <T,>(f: (i: number) => T, cmp: (a: T, b: T) => number) => ps.map((_, i) => i).sort((a, b) => cmp(f(a), f(b)))[0];
    const iCheap = by((i) => rows[i].price_value, (a, b) => a - b);
    const iSmall = by((i) => ps[i]!.width_cm, (a, b) => a - b);
    const iFast = by((i) => (ps[i]!.availability === "in_stock" ? 0 : ps[i]!.lead_time_weeks ?? 99), (a, b) => a - b);
    return object({
      pieces: rows.map((r, i) => ({ ...r, lead_time_weeks: ps[i]!.lead_time_weeks ?? 0, ships_to: ps[i]!.ships_to })),
      highlights: { cheapest: rows[iCheap].id, narrowest: rows[iSmall].id, fastest_to_deliver: rows[iFast].id },
    });
  },
);

// ---------------------------------------------------------------- shortlist_for_brief
server.tool(
  {
    name: "shortlist_for_brief",
    title: "Shortlist pieces for a room brief",
    description:
      "Turn a client brief into a shortlist: for each piece the room needs, return the best 3 options that fit its size limits, the style, and a fair share of the room budget. Use for 'furnish this living room', or after reading a homeowner's room photo (extract style, palette and wall/floor sizes first).",
    inputSchema: z.object({
      room: z.string().describe("e.g. 'living room', 'dining room', 'bedroom'"),
      style: z.string().optional().describe("Dominant style, e.g. 'japandi', 'mid-century', 'warm minimal'"),
      materials: z.array(z.string()).optional().describe("Preferred materials; used for ranking, not as a hard filter"),
      total_budget: z.number().positive().describe("Budget for all pieces together, in currency"),
      currency,
      ships_to: z.string().optional().describe("ISO country code of the delivery address"),
      needs: z
        .array(
          z.object({
            category: z.string().describe("Piece type, e.g. 'sofa', 'sideboard'"),
            max_width_cm: z.number().positive().optional(),
            max_depth_cm: z.number().positive().optional(),
            qty: z.number().int().min(1).default(1),
          }),
        )
        .min(1)
        .max(8),
    }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  async ({ room, style, materials, total_budget, currency: cur, ships_to, needs }, ctx) => {
    // Typical share of a room budget by category, so the sofa doesn't eat the lamp's money.
    const weight: Record<string, number> = { sofa: 5, dining_table: 4, bed: 5, sideboard: 3, shelving: 3, lounge_chair: 2.5, rug: 2, coffee_table: 1.5, desk: 2, dining_chair: 1, side_table: 0.7, lighting: 0.8 };
    const resolved = needs.map((n) => ({ ...n, cat: normalizeCategory(n.category) }));
    const unknown = resolved.filter((n) => !n.cat).map((n) => n.category);
    if (unknown.length === resolved.length) return error(`Unknown categories: ${unknown.join(", ")}`);
    const sum = resolved.reduce((s, n) => s + (n.cat ? (weight[n.cat] ?? 1) * n.qty : 0), 0);

    const base = baseUrl(ctx as Ctx);
    const slots = resolved.filter((n) => n.cat).map((n) => {
      const allowance = Math.round((total_budget * (weight[n.cat!] ?? 1) * n.qty) / sum / n.qty);
      const f: SearchFilters = { category: n.cat, max_width: n.max_width_cm, max_depth: n.max_depth_cm, currency: cur as Currency, ships_to, query: [style, ...(materials ?? [])].filter(Boolean).join(" ") };
      // Allow 25 % stretch per slot; the room total is what really matters.
      let r = search({ ...f, max_price: Math.round(allowance * 1.25) }, base, 3);
      const stretched = r.total === 0;
      if (stretched) r = search({ ...f, sort: "price_asc" }, base, 3);
      return {
        need: n.category,
        qty: n.qty,
        budget_per_piece: fmt(allowance, cur as Currency),
        options: r.results,
        note: stretched ? "Nothing within this slot's share of the budget; showing the cheapest that fit the size." : undefined,
      };
    });
    const cheapestTotal = slots.reduce((s, sl) => s + (sl.options[0] ? Math.min(...sl.options.map((o) => o.price_value)) * sl.qty : 0), 0);
    return object({
      room,
      style: style ?? null,
      total_budget: fmt(total_budget, cur as Currency),
      cheapest_combination: fmt(cheapestTotal, cur as Currency),
      fits_budget: cheapestTotal <= total_budget,
      slots,
      unknown_categories: unknown,
      next_step: "Ask the user which options to keep, then call save_to_project.",
    });
  },
);

// ---------------------------------------------------------------- projects
server.tool(
  {
    name: "list_projects",
    title: "List my projects",
    description: "List the signed-in user's projects and wishlists with item counts.",
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  async (_a, ctx) => object({ projects: listProjects(userId(ctx as Ctx)) }),
);

server.tool(
  {
    name: "save_to_project",
    title: "Save pieces to a project",
    description:
      "Save one or more pieces to a project or wishlist of the signed-in user, creating it if it doesn't exist. Optionally tag the room (e.g. 'living room') and set the project budget. Returns the updated cost summary.",
    inputSchema: z.object({
      project: z.string().describe("Project name or id, e.g. 'Smith loft'. Created if new."),
      piece_ids: z.array(z.string()).min(1).max(20),
      qty: z.number().int().min(1).default(1),
      room: z.string().optional(),
      note: z.string().optional(),
      kind: z.enum(["project", "wishlist"]).default("project"),
      client: z.string().optional().describe("Client name for the project"),
      budget: z.number().positive().optional().describe("Total project budget in the project's currency"),
      currency: z.enum(["USD", "EUR", "GBP"]).optional().describe("Project currency; only used when creating"),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
  async ({ project, piece_ids, qty, room, note, kind, client, budget, currency: cur }, ctx) => {
    const bad = piece_ids.filter((id) => !getPiece(id));
    if (bad.length) return error(`Unknown piece id(s): ${bad.join(", ")}. Nothing was saved.`);
    const { project: p, created } = upsertProject(userId(ctx as Ctx), project, { kind, client, budget, currency: cur });
    for (const id of piece_ids) {
      const existing = p.items.find((i) => i.piece_id === id && (i.room ?? "") === (room ?? ""));
      if (existing) existing.qty += qty;
      else p.items.push({ piece_id: id, qty, room, note, added_at: new Date().toISOString() });
    }
    touch(p);
    return object({ created, saved: piece_ids, summary: costSummary(p) });
  },
);

server.tool(
  {
    name: "update_project",
    title: "Remove, swap or change pieces in a project",
    description:
      "Change a saved project: remove a piece, swap one piece for another (keeps room, qty and note), change a quantity, or set the budget. Returns the updated cost summary so the user sees the impact.",
    inputSchema: z.object({
      project: z.string().describe("Project name or id"),
      action: z.enum(["remove", "swap", "set_qty", "set_budget"]),
      piece_id: z.string().optional().describe("The piece in the project to act on (remove / swap / set_qty)"),
      replacement_id: z.string().optional().describe("For swap: the new piece id"),
      qty: z.number().int().min(1).optional().describe("For set_qty"),
      budget: z.number().positive().optional().describe("For set_budget"),
    }),
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  },
  async ({ project, action, piece_id, replacement_id, qty, budget }, ctx) => {
    const p = findProject(userId(ctx as Ctx), project);
    if (!p) return error(`No project '${project}'. Call list_projects to see the user's projects.`);
    if (action === "set_budget") {
      if (!budget) return error("set_budget needs budget.");
      p.budget = budget;
    } else {
      const item = p.items.find((i) => i.piece_id === piece_id);
      if (!item) return error(`'${piece_id}' is not in ${p.name}. It contains: ${p.items.map((i) => i.piece_id).join(", ") || "nothing yet"}.`);
      if (action === "remove") p.items = p.items.filter((i) => i !== item);
      if (action === "set_qty") {
        if (!qty) return error("set_qty needs qty.");
        item.qty = qty;
      }
      if (action === "swap") {
        if (!replacement_id || !getPiece(replacement_id)) return error("swap needs a valid replacement_id from find_pieces.");
        item.piece_id = replacement_id;
      }
    }
    touch(p);
    return object({ action, summary: costSummary(p) });
  },
);

const summaryOutput = z.object({
  project: z.object({ id: z.string(), name: z.string(), kind: z.string(), client: z.string().optional() }),
  lines: z.array(z.object({ piece_id: z.string(), title: z.string(), room: z.string(), qty: z.number(), unit_price: z.string(), line_total: z.string(), availability: z.string(), seller: z.string() })),
  by_room: z.record(z.string(), z.string()),
  total: z.string(),
  total_value: z.number(),
  budget: z.string().nullable(),
  remaining: z.string().nullable(),
  over_budget: z.boolean(),
  longest_lead_time_weeks: z.number().nullable(),
  sellers: z.number(),
  warnings: z.array(z.string()),
  note: z.string(),
});

export const projectSummary = server.tool(
  {
    name: "get_project_summary",
    title: "Project cost summary",
    description: "Cost summary for a project: line items, totals per room, budget remaining, longest lead time, number of sellers, and warnings (sold pieces, currency conversion). Shows a project board.",
    inputSchema: z.object({ project: z.string().describe("Project name or id") }),
    outputSchema: summaryOutput,
    view: { name: "project-board", description: "Project board with totals and budget bar", prefersBorder: false },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  async ({ project }, ctx) => {
    const p = findProject(userId(ctx as Ctx), project);
    if (!p) return viewError(`No project '${project}'. Call list_projects to see the user's projects.`);
    const s = costSummary(p);
    const text = `${p.name}: ${s.lines.length} line(s), total ${s.total}${s.budget ? ` of ${s.budget} budget (${s.remaining} remaining)` : ""}.${s.warnings.length ? " Warnings: " + s.warnings.join(" ") : ""}`;
    return { content: [{ type: "text" as const, text }], structuredContent: s as z.infer<typeof summaryOutput> };
  },
);

// Small helper for views (hidden from the model): save from the carousel.
export const quickSave = server.tool(
  {
    name: "quick_save",
    title: "Save from carousel",
    description: "Save a piece to the user's default 'Shortlist' wishlist. Used by the carousel view.",
    inputSchema: z.object({ piece_id: z.string() }),
    visibility: "app",
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  async ({ piece_id }, ctx) => {
    if (!getPiece(piece_id)) return error("Unknown piece.");
    const { project: p } = upsertProject(userId(ctx as Ctx), "Shortlist", { kind: "wishlist" });
    if (!p.items.some((i) => i.piece_id === piece_id)) p.items.push({ piece_id, qty: 1, added_at: new Date().toISOString() });
    touch(p);
    return object({ saved: piece_id, project: p.name, items: p.items.length });
  },
);

console.log(`scour demo: ${CATALOG.length} mock pieces, OAuth ${oauthEnabled ? "on (GitHub)" : "off (local dev)"}`);

export default server;
