# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install
npm run dev       # Vite dev server — but /api/* functions DO NOT run here
npm run build     # tsc --noEmit (typecheck) then vite build
npm run preview   # serve the production build

vercel dev        # run the site AND the serverless /api/* functions locally
```

There is no test suite and no linter configured. `npm run build` is the only
gate — it typechecks (`tsc --noEmit`, `strict: true`) before bundling, so run it
to validate a change.

Important: plain `npm run dev` cannot serve `/api/rate`, `/api/items`,
`/api/login`, or `/api/upload` — those `fetch()` calls fail and the app silently
falls back to `DEFAULT_ITEMS` and `FALLBACK_RATE`. Use `vercel dev` to exercise
the live rate, shared catalog, admin login, or image upload locally.

## Architecture

A marketing + storefront site for a silver-bracelet business. The backend is
**four Vercel serverless functions** in [api/](api/). The frontend is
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
  call `fetch` or hold catalog state themselves.
- [src/lib/](src/lib/) — `api.ts` (all `fetch` wrappers), `pricing.ts`
  (`perGramOf`, `priceOf`), `format.ts` (`fmt`).
- [src/components/](src/components/) — storefront sections (`NavBar`, `Hero`,
  `Collection`, `CraftStory`, `WhyStrip`, `InstagramStrip`, `VisitShop`,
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
drawer. See `priceOf` / `perGram` in [src/App.tsx](src/App.tsx).

### Data flow & sources of truth

- **Silver rate** — `GET /api/rate` scrapes fenegosida.org server-side (regex
  over stripped HTML), CDN-cached 1h, falls back to a hardcoded rate on any
  failure. The client also has its own `FALLBACK_RATE`.
- **Catalog** — a single JSON doc `{ items, images }` stored in **Vercel Blob**
  at `sbn/catalog.json` (`DOC_PATH` in [api/_lib.ts](api/_lib.ts)).
  `GET /api/items` reads it (public); `PUT /api/items` overwrites it (admin
  only). Empty/missing catalog → client uses `DEFAULT_ITEMS`
  ([src/data/defaultItems.ts](src/data/defaultItems.ts)).
- **Images** — `images` is a flat `Record<slotId, blobUrl>` inside the same
  catalog doc. `ImageSlot` downscales the picked file client-side (longest side
  capped at `MAX_DIM` = 1600px, re-encoded to JPEG/PNG via canvas) before upload
  — raw phone photos and scans otherwise exceed Vercel's request-body limit and
  the upload 500s (there is no `bodyParser` size config on a standalone
  `@vercel/node` function). `POST /api/upload` stores the base64 dataURL to Blob
  at `sbn/images/<slotId>.<ext>` (`allowOverwrite: true`) and returns the public
  URL; the client then folds that URL into `images` and PUTs the whole catalog.
  Slot IDs are hardcoded strings (`brand-logo`, `hero-photo`, `craft-photo`,
  `photo-<itemId>`, `modal-photo-<itemId>`, `ig-1`..`ig-6`) — see the
  `<ImageSlot>` usages, all now in `AdminPage`.

Any admin write persists the **entire** `{ items, images }` doc via `persistDoc`
— there are no partial/patch updates.

### Auth

Password-only, server-checked, never in the bundle. `ADMIN_PASSWORD` env var
(defaults to `silver123`). `POST /api/login` validates it; on success
`AuthContext` stores the password in `sessionStorage` (`sbn-admin-key`) and
sends it as the `x-admin-key` header on every write. Both `/api/items` (PUT) and
`/api/upload` re-check it via `checkAuth` ([api/_lib.ts](api/_lib.ts)). The
password IS the API key — there is no token/session on the server side.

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
`hero-photo`, `craft-photo`, and `ig-1`..`ig-6`; each item card has a CARD PHOTO
(`photo-<id>`) and a MODAL PHOTO (`modal-photo-<id>`) slot.

### Ordering (no cart/checkout)

Orders are placed by message, not transaction. `ItemModal`'s `orderMessage`
builds a text block (item, size, qty, computed price, and the `/product/:id`
link). Instagram order copies it to clipboard and opens `ig.me/m/<handle>`;
WhatsApp opens `wa.me/<number>` with the text pre-filled.

## Configuration

- Business constants live in [src/constants.ts](src/constants.ts): `IG_HANDLE`,
  `WA_NUMBER` (country code + number, digits only). The Google Maps embed URL is
  inline in [src/components/VisitShop.tsx](src/components/VisitShop.tsx).
- Env vars (Vercel → Settings): `ADMIN_PASSWORD` (change the default!) and
  `BLOB_READ_WRITE_TOKEN` (auto-added when you create the Blob store).

## Conventions

- **Inline styles everywhere.** New UI follows the existing pattern; only
  `:hover`/`:focus` states go in [src/index.css](src/index.css) as `sbn-*`
  classes (inline styles can't express pseudo-selectors).
- **Dark palette:** background `#0d0c0a`, gold accent `#d8c49a`, muted text
  `#a89e8c`, borders `#26221c`/`#3a342a`, headings in Cormorant Garamond serif.
- Prices formatted with `fmt` (rounds + `en-IN` locale grouping).
- Guard optional fields defensively (`it.purity ?? 92.5`, `it.jyala || 0`) —
  admin-created and Blob-loaded items may be missing fields.
