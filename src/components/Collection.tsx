import { useState } from 'react';
import { Link } from 'react-router-dom';
import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { priceOf } from '../lib/pricing';
import { fmt } from '../lib/format';

// With a large catalog (~50 pieces) the homepage stays scannable: show the
// first dozen, expand on demand. Images below the fold lazy-load (ImageSlot).
const INITIAL_COUNT = 12;

export default function Collection() {
  const { items, images, rate } = useCatalog();
  const [showAll, setShowAll] = useState(false);
  const visible = showAll || items.length <= INITIAL_COUNT ? items : items.slice(0, INITIAL_COUNT);

  return (
    <section id="collection" aria-labelledby="collection-heading" style={{ padding: 'clamp(48px,6vw,72px) clamp(20px,4vw,48px)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px 20px', marginBottom: 12 }}>
        <h2 id="collection-heading" style={{ margin: 0, fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(30px,3.5vw,38px)', fontWeight: 500 }}>The collection</h2>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: '0.14em', color: '#6f6858' }}>TAP A PIECE FOR DETAILS &amp; ORDERING</p>
      </div>
      <p style={{ margin: '0 0 40px', fontSize: 14, color: '#a89e8c', maxWidth: 520, lineHeight: 1.7 }}>All pieces are hallmarked 92.5% sterling. Prices follow weight and today's rate — confirm on message before delivery.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))', gap: '32px 24px' }}>
        {visible.map((it) => (
          // A real <a href="/product/id"> rather than an onClick div: this is how
          // crawlers (and anyone middle-clicking) reach the item pages at all.
          <article key={it.id} className="sbn-card" style={{ paddingBottom: 8 }}>
            <Link to={'/product/' + it.id} style={{ display: 'flex', flexDirection: 'column', gap: 14, color: 'inherit' }}>
              <div style={{ aspectRatio: '4/5', position: 'relative', overflow: 'hidden' }}>
                <ImageSlot
                  id={'photo-' + it.id}
                  src={images['photo-' + it.id]}
                  placeholder={it.name + ' photo'}
                  alt={`${it.name} — ${it.purity ?? 92.5}% sterling silver bracelet, about ${it.weight}g`}
                />
              </div>
              <h3 style={{ margin: 0, fontFamily: "'Cormorant Garamond',serif", fontSize: 21, fontWeight: 400 }}>{it.name}</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: '#a89e8c' }}>{it.purity ?? 92.5}% · {it.weight}g</span>
                <span style={{ color: '#d8c49a' }}>NPR {fmt(priceOf(it, rate))}</span>
              </div>
            </Link>
          </article>
        ))}
      </div>
      {visible.length < items.length && (
        <div style={{ textAlign: 'center', marginTop: 44 }}>
          <button type="button" className="sbn-btn-gold-line" onClick={() => setShowAll(true)} style={{ display: 'inline-block', padding: '13px 30px', fontSize: 12, letterSpacing: '0.14em' }}>
            SHOW ALL {items.length} PIECES
          </button>
        </div>
      )}
    </section>
  );
}
