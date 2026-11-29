import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Canonical/OG URLs in index.html and the Sitemap line in robots.txt must be
// absolute, so the production origin is baked in at build time. Precedence:
//   SITE_URL                        — set this when the shop has a custom domain
//   VERCEL_PROJECT_PRODUCTION_URL   — Vercel's own production domain, automatic
//   the .vercel.app default below   — last resort, so a local build still works
// Client code never relies on this (it uses location.origin) and /api/render
// derives it from the request, so only build-time output needs it.
const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  'https://yala-silver-bracelets-nepal.vercel.app'
).replace(/\/+$/, '');

// robots.txt is emitted (not kept in /public) so its Sitemap URL tracks the
// deployed domain. It stays a STATIC file on purpose: a serverless robots.txt
// that 5xx'd would read as "disallow everything" to Googlebot.
//
// The named blocks below are the answer-engine crawlers — AI assistants only
// cite pages they are allowed to fetch, so each one is opted in explicitly
// rather than left to the wildcard.
const AI_AGENTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot', 'Applebot-Extended',
  'Amazonbot', 'Bingbot', 'DuckDuckBot', 'meta-externalagent', 'CCBot',
];

const robotsTxt = [
  '# https://www.robotstxt.org/robotstxt.html',
  '',
  'User-agent: *',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /admin/',
  'Disallow: /api/',
  '',
  '# Search and answer engines: explicitly welcome, same rules.',
  ...AI_AGENTS.flatMap((ua) => [`User-agent: ${ua}`, 'Allow: /', 'Disallow: /admin', 'Disallow: /admin/', 'Disallow: /api/', '']),
  `Sitemap: ${SITE_URL}/sitemap.xml`,
  '',
].join('\n');

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'sbn-seo-assets',
      transformIndexHtml: (html: string) => html.split('__SITE_URL__').join(SITE_URL),
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt });
      },
    },
  ],
});
