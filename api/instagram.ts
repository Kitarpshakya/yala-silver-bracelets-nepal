// GET /api/instagram → the account's latest posts via the Instagram Graph API
// (Instagram API with Instagram Login; Basic Display was shut down Dec 2024).
// Needs env var INSTAGRAM_TOKEN (a long-lived access token for a Business/
// Creator account). Returns { posts: [...] }; on any failure returns
// { posts: [] } so the client can fall back to the manual ig-* image slots.
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { IG_TOKEN_PATH, readJson } from './_lib';

const LIMIT = 6;

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  // Cache at the edge for an hour; posts don't change often.
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=600');

  // Prefer the auto-refreshed token in Blob; fall back to the env seed.
  const stored = await readJson(IG_TOKEN_PATH);
  const token = stored?.token || process.env.INSTAGRAM_TOKEN;
  if (!token) {
    res.status(200).json({ posts: [] });
    return;
  }

  try {
    const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink';
    const url =
      `https://graph.instagram.com/me/media?fields=${fields}` +
      `&limit=${LIMIT}&access_token=${encodeURIComponent(token)}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const data = await r.json();
    if (!Array.isArray(data?.data)) {
      res.status(200).json({ posts: [] });
      return;
    }
    // VIDEO posts have no image media_url — use their thumbnail instead.
    const posts = data.data
      .map((m: any) => ({
        id: m.id,
        image: m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url,
        permalink: m.permalink,
        caption: m.caption || '',
      }))
      .filter((p: any) => p.image && p.permalink)
      .slice(0, LIMIT);
    res.status(200).json({ posts });
  } catch (e) {
    res.status(200).json({ posts: [] });
  }
}
