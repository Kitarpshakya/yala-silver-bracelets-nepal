# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install
npm run dev       # Vite dev server — but /api/* functions DO NOT run here
npm run build     # typecheck src (tsc --noEmit) + api (tsconfig.api.json), then vite build
npm run preview   # serve the production build

vercel dev        # run the site AND the serverless /api/* functions locally
```

There is no test suite and no linter configured. `npm run build` is the only
gate — it typechecks `src/` (`tsc --noEmit`, `strict: true`) and `api/`
(`tsc -p tsconfig.api.json`, Node ESM rules — see the `.js` import convention
below) before bundling, so run it to validate a change.

Important: plain `npm run dev` cannot serve `/api/rate`, `/api/items`,
`/api/login`, `/api/upload`, or `/api/instagram` — those `fetch()` calls fail and
the app silently falls back to `DEFAULT_ITEMS`, `FALLBACK_RATE`, and the manual
`ig-*` image slots. Use `vercel dev` to exercise the live rate, shared catalog,
admin login, image upload, or Instagram feed locally.

## Architecture

A marketing + storefront site for a silver-bracelet business. The backend is
**ten Vercel serverless functions** in [api/](api/) (`rate`, `items`, `login`,
`upload`, `instagram`, the cron `cron/refresh-instagram`, and the SEO trio
`render`, `sitemap`, `llms` plus `og-image`). The frontend is
**react-router-dom** over shared React context — no state library, no CSS
framework; styling is inline styles plus a handful of `:hover` classes in
[src/index.css](src/index.css).

### Frontend module layout

- [src/App.tsx](src/App.tsx) — just the route table.
- [src/main.tsx](src/main.tsx) — wraps `<App>` in `BrowserRouter` →
  `AuthProvider` → `CatalogProvider` (Catalog depends on Auth for the write key).
- [src/context/](src/context/) — `AuthContext` (login/logout/`adminKey`) and
  `CatalogContext` (items, images, rate, `saveState`, and all CRUD/upload
  mutations). Components read state via `useAuth()` / `useCatalog()` — they never
  call `fetch` or hold catalog state themselves. **Item field edits are local
  drafts**: `updateItem`/`addItem` don't persist; `saveItem(id)` / `saveAll()`
  do (per-card SAVE / header SAVE ALL in the CMS), diffed against the
  last-persisted snapshot (`dirtyIds`). Deletes and image uploads persist
  immediately — but against the snapshot's items, so pending drafts never ride
  along with an unrelated write.
- [src/lib/](src/lib/) — `api.ts` (all `fetch` wrappers), `pricing.ts`
  (`perGramOf`, `priceOf`), `format.ts` (`fmt`), `seo.ts` (titles, descriptions,
  FAQ copy, JSON-LD builders — also imported by `/api`), `head.ts` (`applyHead`,
  `useNoIndex`: the client-side `<head>` writer).
- [src/components/](src/components/) — storefront sections (`NavBar`, `Hero`,
  `Collection`, `CraftStory`, `WhyStrip`, `Faq`, `InstagramStrip`, `VisitShop`,
  `Footer`, `RateTicker`), the `ItemModal` route, `ImageSlot`, and the
  `RequireAdmin` route guard.
- [src/pages/](src/pages/) — `HomePage` (storefront + `<Outlet>` for the modal),
  `AdminLoginPage`, `AdminPage` (the full-page CMS).
- [src/constants.ts](src/constants.ts) — `IG_HANDLE`, `WA_NUMBER`, derived URLs,
  `FALLBACK_RATE`.

### The pricing model (central domain concept)

Every price shown is **computed at render time**, never stored:

```
finalPrice = round(weight_grams × perGram + jyala)
perGram    = rate.tenGram / 10
```

`jyala` is the making/labor charge (NPR). Items store `weight`, `purity`,
`jyala`, `sizes`, `desc` — **not** a price. Customers only ever see the computed
final price; the breakdown (metal cost + jyala) is visible only in the admin
drawer. See `priceOf` / `perGramOf` in [src/lib/pricing.ts](src/lib/pricing.ts).

### Data flow & sources of truth

- **Silver rate** — `GET /api/rate` reads FENEGOSIDA's JSON API
  (`https://api.fenegosida.org/api/website/v1/Dashboard/today`, the endpoint
  fenegosida.org's own rate board uses; the site is a client-rendered app, so
  scraping its HTML no longer works). `parseRate` picks the असली चाँदी (silver)
  rows for 10 g and 1 tola and rejects the pair unless tola ≈ 1.166 × 10 g.
  CDN-cached 1h. Each good fetch is persisted to Blob at `RATE_PATH`
  (`sbn/rate.json`); on failure the endpoint falls back to that **last-known
  rate** (`live: false`, 5-min cache) and only uses the hardcoded `SEED` when
  nothing has ever been stored. The client also has its own `FALLBACK_RATE` for
  when `/api/rate` itself is unreachable (e.g. `npm run dev`). Keep `SEED` and
  `FALLBACK_RATE` roughly current.
- **Catalog** — a single JSON doc `{ items, images, rev }` stored in **Vercel
  Blob** at `sbn/catalog.json` (`DOC_PATH` in [api/_lib.ts](api/_lib.ts)).
  `GET /api/items` reads it (public); `PUT /api/items` overwrites it (admin
  only). The public GET is **CDN-cached 60s** (+5 min stale-while-revalidate)
  because each uncached read is a metered Blob `list()` call, so storefront
  visitors see a CMS save within about a minute. `GET /api/items?fresh=…`
  skips every cache (`no-store`); `CatalogContext` uses it whenever an admin
  is logged in (and re-reads on login), so the CMS never writes against a
  cached `rev`. Errors are `no-store`. Empty/missing catalog → client uses `DEFAULT_ITEMS`
  ([src/data/defaultItems.ts](src/data/defaultItems.ts)). Because every write
  replaces the whole doc, three rails guard it:
  - A failed read is **not** an empty catalog: `readJsonStrict` throws, `GET`
    answers 503, and `CatalogContext` sets `status: 'error'`, which hides the
    CMS editor and blocks every write (storefront still shows the defaults).
  - `rev` is an optimistic-concurrency counter: `PUT` must send the rev it was
    based on, else 409 → `saveState: 'conflict'` (another tab/device saved).
  - Client saves run one at a time through a queue in `CatalogContext.persist`,
    each built from the snapshot when its turn comes.
- **Images** — `images` is a flat `Record<slotId, blobUrl>` inside the same
  catalog doc. `ImageSlot` downscales the picked file client-side (longest side
  capped at `MAX_DIM` = 1600px, re-encoded to JPEG/PNG via canvas) before upload
  — raw phone photos and scans otherwise exceed Vercel's request-body limit and
  the upload 500s (there is no `bodyParser` size config on a standalone
  `@vercel/node` function). `POST /api/upload` stores the base64 dataURL to Blob
  at a **new URL every time** (`sbn/images/<slotId>/<timestamp>-<random>.<ext>`
  — Blob URLs are cached long-term, so overwriting a fixed path would keep
  showing visitors the old photo) and returns it; the client then folds that URL
  into `images` and PUTs the whole catalog. The upload also deletes that slot's
  older files once the saved catalog no longer references them and they're over
  an hour old (`deleteStaleSlotImages` — slot-scoped on purpose). Accepts
  JPEG/PNG/WebP/GIF only; `slotId` must be `[a-z0-9-]`.
  Slot IDs are hardcoded strings (`brand-logo`, `hero-photo`, `craft-photo`,
  `shop-photo`,
  `photo-<itemId>`, `modal-photo-<itemId>`, `ig-1`..`ig-6`) — see the
  `<ImageSlot>` usages, all now in `AdminPage`.

- **Instagram feed** — `GET /api/instagram` fetches the account's latest posts
  via the **Instagram Graph API** (Instagram API with Instagram Login; the old
  Basic Display API was shut down Dec 2024), CDN-cached 1h. It needs env var
  `INSTAGRAM_TOKEN` (a long-lived token for a Business/Creator account) and
  returns `{ posts: [] }` on any failure or when the token is unset.
  `InstagramStrip` renders the live posts (linked to their permalink) when the
  feed returns any, and otherwise **falls back to the manual `ig-1`..`ig-6`
  image slots** managed in the CMS — so the strip always shows something.
  Long-lived tokens are auto-refreshed by a daily Vercel Cron
  (`GET /api/cron/refresh-instagram`, scheduled in [vercel.json](vercel.json)):
  it reads the current token (`readIgToken`, or the `INSTAGRAM_TOKEN` env seed on
  first run), calls the Graph API refresh endpoint, and stores the new token with
  `writeIgToken`. Blob 0.x only has public blobs, so the token is written to a
  **random, unlisted path** (`sbn/private/ig-token-<random>.json`, discoverable
  only via `list()` with the RW token) and older copies — including the legacy
  fixed `sbn/ig-token.json` — are deleted. Never store secrets at a fixed Blob
  path. `/api/instagram` prefers the Blob token over the env seed. Guard the cron with `CRON_SECRET` (checked as a Bearer
  header) if set.

Any admin write persists the **entire** `{ items, images, rev }` doc via
`persist` — there are no partial/patch updates.

### SEO & AEO

The storefront is client-rendered, so metadata is served three ways and they
must agree. All copy and every JSON-LD graph come from
[src/lib/seo.ts](src/lib/seo.ts) — change it there, not in the consumers.

- **Static** — [index.html](index.html) carries the home page's title,
  description, canonical, OG/Twitter cards and the site-wide
  `JewelryStore` + `WebSite` + `FAQPage` graph, plus a `<noscript>` text mirror.
  Crawlers that never run JavaScript (WhatsApp / Instagram link previews, GPTBot,
  ClaudeBot, PerplexityBot) see a complete page from the raw HTML.
  `__SITE_URL__` placeholders are substituted at build time by the `sbn-seo-assets`
  plugin in [vite.config.ts](vite.config.ts), which also emits `robots.txt`.
- **Server-rendered** — `/product/:id` is rewritten to
  [api/render.ts](api/render.ts), which fetches the built `index.html`, swaps the
  block between the `<!-- seo:start -->` / `<!-- seo:end -->` markers for that
  item's metadata + `Product`/`BreadcrumbList` JSON-LD, and serves it. The React
  app boots from the same HTML. Unknown ids get a 404 + `noindex`. **Keep the
  markers in index.html.**
- **Client** — `applyHead()` ([src/lib/head.ts](src/lib/head.ts)) rewrites the
  head on SPA navigation. Head tags are split by attribute: `[data-seo]` is
  per-page and replaced wholesale on every navigation; `[data-seo-static]` is the
  site-wide graph and is never touched. `HomePage` owns the home head (and the
  `ItemList` graph) but skips while `/product/:id` is matched; `ItemModal` owns
  the product head; `useNoIndex()` keeps both admin pages out of every index.

Generated endpoints (rewritten in [vercel.json](vercel.json), all reading the
live catalog so a CMS edit needs no redeploy):

| URL | Function | Notes |
| --- | --- | --- |
| `/sitemap.xml` | [api/sitemap.ts](api/sitemap.ts) | home + every item |
| `/llms.txt` | [api/llms.ts](api/llms.ts) | plain-text brief for answer engines: pricing formula, ordering, live catalogue, FAQ |
| `/og-cover.jpg` | [api/og-image.ts](api/og-image.ts) | proxies the uploaded `hero-photo`; a real `public/og-cover.jpg` overrides it (static files beat rewrites) |

`robots.txt` is emitted as a **static** file on purpose — a serverless robots.txt
that 5xx'd would read as "disallow everything" to Googlebot.

See [SEO.md](SEO.md) for the manual, off-repo tasks (Search Console, Business
Profile, the OG cover image, the facts nobody has confirmed yet).

### Auth

Password-only, server-checked, never in the bundle. `ADMIN_PASSWORD` env var —
**required; there is no default**: when unset, login and every write fail closed
with 503 (set it in `.env.local` for `vercel dev` too). `POST /api/login`
validates it; on success `AuthContext` stores the password in `sessionStorage`
(`sbn-admin-key`) and sends it as the `x-admin-key` header on every write. Both
`/api/items` (PUT) and `/api/upload` re-check it via `checkAuth`
([api/_lib.ts](api/_lib.ts)). All checks go through `authorize`
([api/_auth.ts](api/_auth.ts)): constant-time compare, and 10 wrong guesses per
IP lock that IP out for 15 min (429). The lockout is in-memory per function
instance — a speed bump, not a guarantee; a Vercel Firewall rate-limit rule on
`/api/login` is the real fix. The password IS the API key — there is no
token/session on the server side.

### Routing (react-router-dom, path-based)

- `/` → `HomePage` (the full scrolling storefront; `#top`/`#collection`/`#craft`/
  `#contact` are in-page anchors).
- `/product/:id` → `ItemModal`, a nested route rendered through `HomePage`'s
  `<Outlet>` so the modal overlays the storefront. Closing navigates to `/`.
  These are the shareable item links included in order messages.
- `/admin/login` → `AdminLoginPage`.
- `/admin` → `AdminPage` (full-page CMS), wrapped in `RequireAdmin`, which
  redirects to `/admin/login` when not authed.
- Unknown paths redirect to `/`.

Path-based routing works because `vercel.json` rewrites all non-`/api/` paths to
`index.html` (and Vite's dev server does the same SPA fallback).

All admin editing lives in the CMS at `/admin` — the storefront is strictly
read-only. Storefront `ImageSlot`s render without the `editable`/`onUpload`
props, so nothing on the public site (or the `/product/:id` modal) opens an
upload dialog, even when an admin is logged in. Every image slot is instead
managed from `AdminPage`: a "Site images" section covers `brand-logo`,
`hero-photo`, `craft-photo`, `shop-photo`, and `ig-1`..`ig-6`; each item card has a CARD PHOTO
(`photo-<id>`) and a MODAL PHOTO (`modal-photo-<id>`) slot.

### Ordering (no cart/checkout)

Orders are placed by message, not transaction. `ItemModal`'s `orderMessage`
builds a text block (item, size, qty, computed price, and the `/product/:id`
link). Instagram order copies it to clipboard and opens `ig.me/m/<handle>`;
WhatsApp opens `wa.me/<number>` with the text pre-filled.

## Configuration

- Business constants live in [src/constants.ts](src/constants.ts): `IG_HANDLE`,
  `WA_NUMBER` (country code + number, digits only). The Google Maps embed URL is
  `MAP_SRC` in [src/components/VisitShop.tsx](src/components/VisitShop.tsx), shown as an
  inset over the `shop-photo` slot that expands to the full panel on click.
- `SITE_URL` (env var) — the public origin used for canonical/OG URLs and the
  sitemap line in `robots.txt`. Only needed once a custom domain is in play;
  otherwise Vercel's `VERCEL_PROJECT_PRODUCTION_URL` is used automatically.
- Env vars (Vercel → Settings): `ADMIN_PASSWORD` (required — no default),
  `BLOB_READ_WRITE_TOKEN` (auto-added when you create the Blob store), and
  `INSTAGRAM_TOKEN` (optional — a long-lived Instagram Graph API token seed;
  without it the Instagram strip uses the manual `ig-*` slots). The token is
  auto-refreshed daily by the `cron/refresh-instagram` function (which writes the
  rolling token to Blob), so `INSTAGRAM_TOKEN` only needs to be a valid seed
  once. Optionally set `CRON_SECRET` to lock down the cron endpoint.

## Conventions

- **Relative imports in `api/` — and in every `src/` file `api/` imports
  (`lib/seo`, `lib/pricing`, `lib/format`, `constants`, `data/defaultItems`,
  `types`) — must end in `.js`** (`import { readDoc } from './_lib.js'`).
  `package.json` is `"type": "module"`, so Vercel runs each function as native
  ESM, where an extensionless relative import fails at startup and EVERY
  endpoint 500s with `FUNCTION_INVOCATION_FAILED` (this took the sitemap,
  product pages and `/api/rate` down in production). `tsconfig.api.json`
  (NodeNext) enforces it as part of `npm run build`; Vite resolves `.js` to the
  `.ts` file, so the frontend is unaffected.

- **Inline styles everywhere.** New UI follows the existing pattern; only
  `:hover`/`:focus` states go in [src/index.css](src/index.css) as `sbn-*`
  classes (inline styles can't express pseudo-selectors).
- **Dark palette:** background `#0d0c0a`, gold accent `#d8c49a`, muted text
  `#a89e8c`, borders `#26221c`/`#3a342a`, headings in Cormorant Garamond serif.
- Prices formatted with `fmt` (rounds + `en-IN` locale grouping).
- Guard optional fields defensively (`it.purity ?? 92.5`, `it.jyala || 0`) —
  admin-created and Blob-loaded items may be missing fields.
