# SEO & AEO — what's in the repo, and what only you can do

The technical layer is implemented and building (`npm run build`). See the
**SEO & AEO** section of [CLAUDE.md](CLAUDE.md) for how it fits together.

Everything below is a task **outside the code** — an account to open, an asset to
produce, or a business fact nobody has confirmed. They are ordered by impact.

---

## 1. Blockers — do these first

### 1.1 Set the real domain

Canonical tags, OG URLs and the `Sitemap:` line in `robots.txt` are baked in at
build time. With no configuration they fall back to
`https://yala-silver-braceles-nepal.vercel.app`.

- If you keep the `.vercel.app` domain: nothing to do, Vercel's
  `VERCEL_PROJECT_PRODUCTION_URL` is picked up automatically.
- **If you attach a custom domain** (e.g. `yalasilver.com.np`): add an env var
  `SITE_URL = https://yalasilver.com.np` in Vercel → Settings → Environment
  Variables (Production **and** Preview), then redeploy. Getting this wrong
  points every canonical at a domain you don't own — it is the single most
  damaging thing on this list.
- Pick **one** hostname (with or without `www`) and 301-redirect the other in
  Vercel → Settings → Domains.

### 1.2 Verify the deploy actually serves the new endpoints

After the first deploy, open each of these and confirm what comes back:

- `https://<domain>/robots.txt` — text, ends with a `Sitemap:` line on your domain
- `https://<domain>/sitemap.xml` — XML listing `/` plus every item
- `https://<domain>/llms.txt` — the plain-text brief, with today's prices
- `https://<domain>/product/classic-rope` — **view source** (not DevTools): the
  `<title>` and `og:*` tags must name the bracelet, not the home page
- `https://<domain>/og-cover.jpg` — your hero photo (404 until one is uploaded)

`/api/render`, `/api/sitemap` and `/api/llms` import from `src/` (shared metadata
module). If a deploy ever fails to bundle them, that import is the first thing to
check.

### 1.3 A real social preview image

`/og-cover.jpg` currently proxies whatever hero photo is uploaded in `/admin`, so
it is never broken — but a photo cropped for the hero is not cropped for a link
preview. **Make a 1200 × 630 JPG** (product shot, logo, maybe the price promise),
save it as `public/og-cover.jpg` and commit it. A static file at that path
overrides the proxy automatically — no code change.

This matters more here than on most sites: every order link gets pasted into
WhatsApp and Instagram DMs, and that image is the first thing the customer sees.

### 1.4 Upload real photos

Image alt text, `Product` structured data and the link previews all improve with
real photography. The bundled `/dummy/*.svg` placeholders are deliberately
excluded from social previews (crawlers can't render SVG), so until real photos
are uploaded in `/admin`, every preview falls back to the OG cover.

---

## 2. Accounts and listings (the biggest AEO lever)

Answer engines lean heavily on third-party corroboration. A shop that exists in
Google's local index and has consistent contact details everywhere gets cited;
one that only exists on its own website usually does not.

- [ ] **Google Search Console** — add the property, verify by DNS, submit
      `https://<domain>/sitemap.xml`, then use *URL Inspection → Test live URL* on
      one product page and confirm the rendered HTML contains the product title.
- [ ] **Bing Webmaster Tools** — same, and it feeds Copilot. Import from Search
      Console for a one-click setup.
- [ ] **Google Business Profile** — the highest-impact item for a physical shop.
      Claim the existing "Yala Silver Bracelet Nepal" listing (it already appears
      in Maps — the embed on the site points at it). Fill in the exact street
      address, opening hours, phone, category ("Jewelry store" / "Silversmith"),
      photos, and the website URL. Local-pack results and "silver bracelet shop
      near me" answers come from here, not from the site.
- [ ] Make sure the **name, address and phone are byte-identical** on the site,
      Google Business Profile, Instagram and Facebook. Inconsistent NAP is the
      classic reason a local business fails to consolidate into one entity.
- [ ] Add the website link to the Instagram bio (a real, followed link from an
      established profile is one of the few backlinks you fully control).

---

## 3. Business facts the code could not assert

The structured data on the site only claims what the site already said. These
fields are **deliberately missing** because nobody has confirmed them — each one
is a question an answer engine will be asked. Send me the answers (or edit
`src/lib/seo.ts` and `index.html` together) and they can be added:

| Missing | Where it would go | Why it matters |
| --- | --- | --- |
| Street address + postal code | `PostalAddress` in `businessLd()` and the static graph in `index.html`, plus the `<address>` block in `VisitShop.tsx` | Currently only "Lalitpur, Bagmati Province, NP" |
| Opening hours | `openingHoursSpecification` | "Are they open now?" is one of the most asked local questions |
| A voice phone number | `telephone` (currently the WhatsApp number) | |
| Shipping — domestic and international, cost, carrier | A new FAQ entry + `shippingDetails` on the offers | The most common unanswered question for a jewellery shop that sells by DM |
| Returns / exchange policy | A new FAQ entry + `hasMerchantReturnPolicy` | Google flags product data without it |
| Payment methods (eSewa, Khalti, bank transfer, cash) | `paymentAccepted` | |
| Year founded, "three generations" — since when? | `foundingDate` | Supports the craft story |
| Whether pieces are hallmarked by a body, or purity is in-house | FAQ wording | The FAQ currently says "the same standard as hallmarked sterling worldwide", which is a claim about the standard, not a certification claim |

**Do not invent these.** Structured data that contradicts reality is worse than
structured data that is silent.

---

## 4. Content worth writing (this is what gets quoted)

The FAQ block answers six questions, which is the floor. Answer engines cite
pages that answer a question completely and specifically. The highest-value
additions, roughly in order:

1. **A "silver rate today" explainer page** — what the FENEGOSIDA rate is, how
   tola vs 10-gram works, a worked example ("an 18 g rope bracelet at today's
   rate costs …"). The site already computes this live; nobody else in the niche
   explains it. This is the strongest candidate for a page that gets cited.
2. **A sizing guide** — how to measure a wrist, what S/M/L/XL mean in cm.
   Removes the most common pre-purchase question.
3. **Care instructions** — how to stop sterling tarnishing in the Kathmandu
   monsoon. Cheap to write, gets linked to.
4. **What is chaandi / what is jyala** — glossary content that maps local terms
   to what a foreign buyer searches for.
5. **Photos with the shop and the silversmiths** — first-hand evidence is
   weighted heavily now; stock-looking pages are not.

Each of these needs a route in [src/App.tsx](src/App.tsx) and a rewrite entry —
say the word and I'll wire the pages up.

---

## 5. Periodic checks

- [ ] Run each page through the [Rich Results Test](https://search.google.com/test/rich-results)
      — home (JewelryStore + FAQPage) and one product (Product + BreadcrumbList).
- [ ] Check a product link in the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/)
      and paste one into a WhatsApp chat to yourself. Re-scrape after changing the
      OG image — WhatsApp caches previews hard.
- [ ] PageSpeed Insights on mobile. The hero photo is the LCP element; it now
      loads eagerly, but a 4 MB upload will still sink the score. Uploads are
      downscaled to 1600 px by the CMS — keep it that way.
- [ ] After adding or renaming items, re-check `/sitemap.xml`. Renaming an item's
      `id` changes its URL and orphans the old one; there are no redirects for it.

---

## 6. Deliberately not done

- **No analytics.** Nothing is installed and no consent banner exists. If you add
  Google Analytics or Vercel Analytics, that is a privacy decision, not a
  technical one — say so and it can be added.
- **No hreflang / Nepali translation.** The site is English-only. A `ne`
  translation would be a real project, not a tag.
- **No review or rating markup.** Inventing `aggregateRating` is a manual action
  from Google. If you collect real reviews, they can be marked up then.
- **No prerendering of the home page.** It doesn't need it: its full metadata and
  a text mirror are already in the static HTML. Only `/product/:id` is rendered
  server-side, because only it varies per item.
