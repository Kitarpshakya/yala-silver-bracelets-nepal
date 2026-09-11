import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { WA_URL } from '../constants';

export default function Hero() {
  const { images } = useCatalog();
  return (
    <section id="top" aria-labelledby="hero-heading" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))', borderBottom: '1px solid #26221c' }}>
      <div style={{ padding: 'clamp(48px,7vw,88px) clamp(20px,4vw,48px)', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 26, animation: 'sbn-rise .7s ease both' }}>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: '0.28em', color: '#d8c49a', lineHeight: 1.6 }}>HANDCRAFTED IN KATHMANDU · 92.5% STERLING</p>
        <h1 id="hero-heading" style={{ margin: 0, fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(40px,5vw,62px)', lineHeight: 1.06, fontWeight: 500, textWrap: 'balance' }}>Silver that carries the hands of Nepali artisans</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: '#a89e8c', maxWidth: 440 }}>Every bracelet is hand-finished sterling silver, weighed and priced against the day's chaandi rate. Order directly — we reply on Instagram and WhatsApp.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 8 }}>
          <a className="sbn-btn-gold" href="#collection" style={{ padding: '14px 30px', fontSize: 13, letterSpacing: '0.1em', fontWeight: 600, whiteSpace: 'nowrap' }}>VIEW COLLECTION</a>
          <a className="sbn-btn-line" href={WA_URL} target="_blank" rel="noreferrer" style={{ padding: '14px 30px', fontSize: 13, letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>MESSAGE US</a>
        </div>
      </div>
      <div style={{ position: 'relative', minHeight: 'clamp(360px,45vw,540px)' }}>
        <ImageSlot
          id="hero-photo"
          src={images['hero-photo']}
          placeholder="hero bracelet photo — from your IG"
          alt="Handcrafted 92.5% sterling silver bracelet by Yala Silver Bracelet Nepal"
          priority
        />
      </div>
    </section>
  );
}
