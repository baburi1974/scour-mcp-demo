# scour-mcp-demo — furniture sourcing over MCP

A remote MCP server (TypeScript, [mcp-use](https://mcp-use.com)) that lets an AI assistant — Claude, ChatGPT, or any MCP client — help someone **furnish a room from brief to cost summary**: search independent galleries, studios and makers by exact dimensions, material, period, budget and stock, then save, compare and swap pieces in the user's own projects.

It runs against a **mock catalog** (28 pieces across 12 categories, 3 currencies) served by the same process, so the MCP layer can be designed and tested without touching a production backend.

> Built by Babur Baburi (Baburi.AI) as a working sample for scour.design.

## Try it

- **Endpoint:** `https://<deployment>.run.mcp-use.com/mcp` (see repo description)
- In Claude: *Settings → Connectors → Add custom connector* → paste the URL → sign in with GitHub.
- In ChatGPT: *Settings → Apps → Developer mode → Create* → paste the URL.

Then ask:

> Find me a walnut sideboard under 180 cm wide for under $4,000.

> Furnish a japandi living room for $15k: sofa, coffee table, rug and a pendant lamp. Ships to the US.

> Save the Danish sideboard and the low walnut coffee table to a project "Smith loft", budget $12,000 — then swap the sideboard for something narrower and show me the cost summary.

## Tools

Designed around what a designer is trying to get done, not around API endpoints.

| Tool | What it's for |
|---|---|
| `find_pieces` | Find specific pieces. Hard filters for category (plain words: "credenza" → sideboard), materials, width/depth/height (cm or inches), price per piece in the user's currency, period, style, ships-to country, seller (a salesperson's own inventory). Returns compact cards, `total`, `next_cursor`, and **`near_misses`** — pieces failing exactly one constraint with the reason ("213 cm wide, 33 cm over"). Renders a **carousel widget** with Save buttons. |
| `get_piece_details` | Full specs (cm and inches), maker, seller, lead time, shipping, image URLs for mood boards / room visualisation. |
| `compare_pieces` | 2–5 pieces side by side, with cheapest / narrowest / fastest-to-deliver called out. |
| `shortlist_for_brief` | Turns a room brief (room, style, total budget, list of needed pieces with size limits) into 3 options per piece, splitting the budget by typical category weights. Also the entry point after the assistant reads a homeowner's room photo. |
| `list_projects` | The signed-in user's projects and wishlists. |
| `save_to_project` | Save pieces (with room, qty, note), creating the project if needed. Returns the updated cost summary. |
| `update_project` | Remove, swap (keeps room/qty/note), change qty, set budget. |
| `get_project_summary` | Totals per room, budget remaining, longest lead time, number of sellers, warnings (sold pieces, FX conversion). Renders a **project board widget**. |

### Ergonomics choices

- **Responses sized for the context window.** List results are short cards with a pre-formatted dimension string and price; full specs only on request. Default page size 6, cursor pagination.
- **No dead ends.** Empty results come with near misses that name the one constraint to relax.
- **Plain-language inputs.** Category synonyms, units (`cm`/`in`) and currency are parameters, not things the model has to convert itself.
- **Helpful errors.** Unknown ids or categories return what *is* valid ("It contains: sb-101, ct-601").
- **Annotations** (`readOnlyHint`, `destructiveHint`) on every tool so hosts can skip confirmations for reads.

## Sign-in (OAuth 2.1)

The server is its own OAuth 2.1 authorization server (dynamic client registration, PKCE S256, client ID metadata documents) in front of **GitHub as the identity provider**, via `oauthProxy` from `mcp-use/oauth`. Claude and ChatGPT discover it from `/.well-known/oauth-protected-resource/mcp`, register, and the user signs in with GitHub. Tools only see `ctx.auth.user.subject`, so projects are per user.

Swapping GitHub for the platform's own login (Supabase, Auth0, WorkOS, Clerk, Better Auth…) is a one-line provider change; tools don't change.

Environment variables:

```
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
MCP_USE_OAUTH_SECRET=...   # openssl rand -base64 32
MCP_PUBLIC_URL=https://<host>/mcp   # canonical resource URL behind a proxy
```

GitHub OAuth app callback URL: `https://<host>/mcp/oauth/callback`.
Without these variables the server runs unauthenticated for local development.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000/mcp + inspector
npm run typecheck
```

## Moving to the real platform

- Replace `src/catalog.ts` / `src/search.ts` with calls to the listings API (keep the tool contracts).
- Replace the in-memory project store in `src/projects.ts` with the platform's Projects API, called as the signed-in user.
- Replace the single-instance OAuth store (`src/oauth-store.ts`) with `postgresStorage` or `redisStorage` so sign-ins survive redeploys and scale across instances.
- Images: `/images/:id.svg` are placeholders; real listings return gallery photos.

## Layout

```
index.ts               tools, OAuth, image route
src/catalog.ts         mock listings + demo FX rates
src/search.ts          filtering, ranking, near misses, compact cards
src/projects.ts        per-user projects and cost summary
src/images.ts          placeholder images
views/piece-carousel   MCP App widget for find_pieces
views/project-board    MCP App widget for get_project_summary
```
