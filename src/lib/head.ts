// Client-side <head> management. The storefront is a SPA, so a route change has
// to rewrite the title, description, canonical, social cards and JSON-LD itself.
//
// Two classes of tags live in the head:
//   [data-seo-static] — site-wide (business / website / FAQ JSON-LD). Written
//                       once in index.html, never touched here.
//   [data-seo]        — per-page. Written in index.html (home defaults) or
//                       injected by /api/render (product pages), then REPLACED
//                       wholesale on every navigation by applyHead() below.
// Keeping the two apart means an in-app navigation can never drop the business
// entity, and a server-rendered product page never ends up with duplicate tags.
import { useEffect } from 'react';
import { ldJson } from './seo';

export interface HeadTags {
  title: string;
  description: string;
  canonical: string;
  image?: string;
  type?: 'website' | 'product' | 'article';
  robots?: string;
  /** JSON-LD graphs for this page (product, breadcrumb, item list, …). */
  jsonLd?: unknown[];
}

const MANAGED = '[data-seo]';

function meta(attr: 'name' | 'property', key: string, content: string): HTMLMetaElement {
  const el = document.createElement('meta');
  el.setAttribute(attr, key);
  el.setAttribute('content', content);
  el.setAttribute('data-seo', '');
  return el;
}

export function applyHead(tags: HeadTags): void {
  const head = document.head;
  head.querySelectorAll(MANAGED).forEach((el) => el.remove());

  document.title = tags.title;

  const frag = document.createDocumentFragment();
  frag.append(
    meta('name', 'description', tags.description),
    meta('name', 'robots', tags.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'),
    meta('property', 'og:type', tags.type || 'website'),
    meta('property', 'og:title', tags.title),
    meta('property', 'og:description', tags.description),
    meta('property', 'og:url', tags.canonical),
    meta('name', 'twitter:card', tags.image ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', tags.title),
    meta('name', 'twitter:description', tags.description),
  );

  const link = document.createElement('link');
  link.rel = 'canonical';
  link.href = tags.canonical;
  link.setAttribute('data-seo', '');
  frag.append(link);

  if (tags.image) {
    frag.append(meta('property', 'og:image', tags.image), meta('name', 'twitter:image', tags.image));
  }

  for (const graph of tags.jsonLd || []) {
    if (!graph) continue;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo', '');
    script.textContent = ldJson(graph);
    frag.append(script);
  }

  head.append(frag);
}

/** Absolute URL on the current origin — always correct, whatever the domain. */
export const siteUrl = (path = '/') =>
  (typeof location === 'undefined' ? '' : location.origin) + (path.startsWith('/') ? path : '/' + path);

/** Make an image URL absolute (Blob URLs already are; /dummy/*.svg are not). */
export function absImage(src?: string): string | undefined {
  if (!src) return undefined;
  if (/^https?:\/\//i.test(src)) return src;
  // Social/AI crawlers can't use an SVG preview — fall back to the OG cover.
  if (/\.svg($|\?)/i.test(src)) return siteUrl('/og-cover.jpg');
  return siteUrl(src);
}

/** Keep a page (the admin CMS and its login) out of every index. */
export function useNoIndex(title: string): void {
  useEffect(() => {
    applyHead({
      title,
      description: '',
      canonical: siteUrl(location.pathname),
      robots: 'noindex, nofollow, noarchive',
    });
  }, [title]);
}
