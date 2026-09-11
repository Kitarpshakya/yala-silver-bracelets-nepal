import { useEffect, useState } from 'react';
import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { fetchInstagram } from '../lib/api';
import { IG_HANDLE, IG_URL } from '../constants';
import type { InstagramPost } from '../types';

export default function InstagramStrip() {
  const { images } = useCatalog();
  const [posts, setPosts] = useState<InstagramPost[]>([]);

  // Pull the live feed once. Empty result (token missing / fetch failed) leaves
  // `posts` empty and we render the manual ig-* slots instead.
  useEffect(() => { fetchInstagram().then(setPosts); }, []);

  const live = posts.length > 0;

  return (
    <section id="instagram" aria-labelledby="ig-heading" style={{ padding: 'clamp(44px,6vw,64px) clamp(20px,4vw,48px)', borderBottom: '1px solid #26221c' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px 20px', marginBottom: 28 }}>
        <h2 id="ig-heading" style={{ margin: 0, fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(26px,3vw,30px)', fontWeight: 500 }}>From our Instagram</h2>
        <a href={IG_URL} target="_blank" rel="noreferrer" style={{ fontSize: 12, letterSpacing: '0.14em', whiteSpace: 'nowrap' }}>@{IG_HANDLE} →</a>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))', gap: 10 }}>
        {live
          ? posts.map((p) => (
              <a key={p.id} href={p.permalink} target="_blank" rel="noreferrer" className="sbn-card" style={{ aspectRatio: '1/1', position: 'relative', overflow: 'hidden', display: 'block' }}>
                <img src={p.image} alt={p.caption.slice(0, 80) || 'Instagram post'} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </a>
            ))
          : [1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} style={{ aspectRatio: '1/1', position: 'relative' }}>
                <ImageSlot id={'ig-' + n} src={images['ig-' + n]} placeholder="IG post" alt={'Sterling silver bracelet from the Yala Silver Bracelet Nepal Instagram feed (' + n + ')'} />
              </div>
            ))}
      </div>
    </section>
  );
}
