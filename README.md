# Yala Silver Bracelet Nepal

Dark-themed marketing site for handcrafted 92.5% sterling silver bracelets.
Vite + React + TypeScript, ready to deploy on Vercel.

## Features

- **Homepage** — hero, collection grid, craft story, why-92.5, Instagram strip, shop map, footer
- **Item detail modal** — purity / weight / computed price, size picker, quantity
- **Order by message** — buttons open Instagram DM (order text copied to clipboard) or WhatsApp (text pre-filled), including a deep link to the item (`#item-<id>`)
- **Live silver rate** — `/api/rate` (Vercel serverless fn) scrapes fenegosida.org server-side; falls back to the last-known rate on failure. Cached 1h
- **Shared CMS** — visit `/admin`, log in, edit title / weight / purity / jyala / sizes / description per item, add or delete items. Final price = weight × today's per-gram rate + jyala; customers only ever see the final price. The catalog is stored in **Vercel Blob** (`/api/items`), so edits are visible to all visitors (within about a minute — the public read is CDN-cached)
- **Images** — manage each item's photo right in the `/admin` CMS, or (while logged in as admin) drag-and-drop (or click) any placeholder on the storefront; images upload to Vercel Blob via `/api/upload` and are served to everyone

## Configure

Edit the constants in `src/constants.ts`:

- `IG_HANDLE` — your Instagram handle
- `WA_NUMBER` — WhatsApp number with country code, digits only (e.g. `97798XXXXXXXX`)

### Environment variables (Vercel → Project → Settings)

- `ADMIN_PASSWORD` — admin password for `/admin` and write APIs. **Required** — there is no default; without it admin login is disabled
- `BLOB_READ_WRITE_TOKEN` — added automatically when you create a Blob store: Project → Storage → Create → Blob

The password is checked server-side (`/api/login`, and on every write via the
`x-admin-key` header) — it is never shipped in the client bundle.

## Develop

```bash
npm install
npm run dev
```

(`/api/*` functions only run on Vercel — locally use `vercel dev`; plain `npm run dev` falls back to the default catalog and rate.)

## Deploy to Vercel

```bash
npm i -g vercel
vercel
```

Or push this folder to a GitHub repo and import it at vercel.com/new — the
included `vercel.json` is picked up automatically. Then create the Blob store
(Storage tab) and set `ADMIN_PASSWORD`.
