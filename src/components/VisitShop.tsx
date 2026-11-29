import { useEffect, useRef, useState } from 'react';
import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { IG_URL, WA_NUMBER, WA_URL } from '../constants';

const MAP_SRC =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d221.70254587430549!2d85.32403527479933!3d27.672846999999994!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39eb190066c56617%3A0x5ce25249fd7827d9!2sYala%20Silver%20Bracelet%20Nepal!5e1!3m2!1sen!2snp!4v1783850925889!5m2!1sen!2snp';

// The right-hand panel is the shop photo (`shop-photo` slot, managed in the
// CMS), with the map as a small inset in its top-right corner. Clicking the
// inset grows the map over the whole photo; ✕ or Escape shrinks it back. It is
// ONE iframe that only changes size, so the map never reloads on toggle. While
// collapsed the iframe ignores the pointer, so a click always means "expand"
// rather than accidentally panning a thumbnail-sized map.
export default function VisitShop() {
  const { images } = useCatalog();
  const [mapOpen, setMapOpen] = useState(false);
  const expandRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggled = useRef(false);

  useEffect(() => {
    // Move focus with the state change (but not on first render).
    if (toggled.current) (mapOpen ? closeRef : expandRef).current?.focus({ preventScroll: true });
    toggled.current = true;
    if (!mapOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMapOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mapOpen]);

  const inset = 'clamp(10px,2vw,18px)';

  return (
    <section id="visit" aria-labelledby="visit-heading" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,380px),1fr))', borderBottom: '1px solid #26221c' }}>
      <div style={{ padding: 'clamp(48px,6vw,72px) clamp(20px,4vw,48px)', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22 }}>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: '0.28em', color: '#d8c49a' }}>VISIT THE SHOP</p>
        <h2 id="visit-heading" style={{ margin: 0, fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(30px,3.5vw,38px)', lineHeight: 1.15, fontWeight: 500 }}>Yala Silver Bracelet Nepal</h2>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.8, color: '#a89e8c', maxWidth: 400 }}>See the pieces in person, get sized on the spot, and watch the workshop at work. Message us before you visit and we'll keep your piece ready.</p>
        {/* Name / address / contact in one place — the block local search reads. */}
        <address style={{ margin: 0, fontStyle: 'normal', fontSize: 14, lineHeight: 1.9, color: '#a89e8c' }}>
          Lalitpur (Yala), Kathmandu Valley<br />
          Bagmati Province, Nepal<br />
          <a href={WA_URL} target="_blank" rel="noreferrer">WhatsApp +{WA_NUMBER}</a>
          {' · '}
          <a href={IG_URL} target="_blank" rel="noreferrer">Instagram DM</a>
        </address>
        <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
          <a className="sbn-btn-line" href="https://maps.google.com/?q=Yala+Silver+Bracelet+Nepal" target="_blank" rel="noreferrer" style={{ fontSize: 12, letterSpacing: '0.14em', padding: '12px 24px' }}>GET DIRECTIONS</a>
        </div>
      </div>

      <div style={{ position: 'relative', minHeight: 'clamp(340px,40vw,460px)', borderTop: '1px solid #26221c', overflow: 'hidden' }}>
        <ImageSlot
          id="shop-photo"
          src={images['shop-photo']}
          placeholder="shop photo"
          alt="The Yala Silver Bracelet Nepal shop in Lalitpur, Kathmandu Valley"
        />

        {/* map: inset thumbnail ⇄ full panel */}
        <div
          style={{
            position: 'absolute',
            zIndex: 2,
            top: mapOpen ? 0 : inset,
            right: mapOpen ? 0 : inset,
            width: mapOpen ? '100%' : 'clamp(150px,36%,230px)',
            height: mapOpen ? '100%' : 'clamp(112px,30%,170px)',
            border: mapOpen ? '0 solid #3a342a' : '1px solid #3a342a',
            boxShadow: mapOpen ? 'none' : '0 8px 24px rgba(0,0,0,0.55)',
            background: '#141210',
            overflow: 'hidden',
            transition: 'top .35s ease, right .35s ease, width .35s ease, height .35s ease, box-shadow .35s ease',
          }}
        >
          <iframe
            title="Map to Yala Silver Bracelet Nepal, Lalitpur"
            src={MAP_SRC}
            tabIndex={mapOpen ? 0 : -1}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, filter: 'grayscale(0.35) brightness(0.92)', pointerEvents: mapOpen ? 'auto' : 'none' }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
          {mapOpen ? (
            <button
              ref={closeRef}
              type="button"
              onClick={() => setMapOpen(false)}
              aria-label="Close map and show the shop photo"
              style={{ position: 'absolute', top: 12, right: 12, fontSize: 11, letterSpacing: '0.12em', padding: '8px 12px', background: 'rgba(13,12,10,0.9)', color: '#ece8e1', border: '1px solid #3a342a' }}
            >
              ✕ SHOP PHOTO
            </button>
          ) : (
            <button
              ref={expandRef}
              type="button"
              onClick={() => setMapOpen(true)}
              aria-label="Expand map"
              style={{ position: 'absolute', inset: 0, cursor: 'zoom-in', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-start', padding: 8 }}
            >
              <span style={{ fontSize: 10, letterSpacing: '0.14em', padding: '4px 8px', background: 'rgba(13,12,10,0.88)', color: '#d8c49a', border: '1px solid #3a342a' }}>MAP ⤢</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
