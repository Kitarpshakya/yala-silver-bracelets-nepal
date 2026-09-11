import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { IG_HANDLE, IG_URL } from '../constants';

export default function NavBar() {
  const { images } = useCatalog();
  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px 24px', flexWrap: 'wrap', padding: '14px clamp(20px,4vw,48px)', borderBottom: '1px solid #26221c', background: 'rgba(13,12,10,0.94)', backdropFilter: 'blur(8px)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 48, height: 48, flex: 'none', position: 'relative' }}>
          <ImageSlot id="brand-logo" src={images['brand-logo']} placeholder="logo" alt="Yala Silver Bracelet Nepal logo" fit="contain" circle priority />
        </div>
        <a href="#top" style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 23, letterSpacing: '0.14em', color: '#ece8e1' }}>
          YALA SILVER BRACELET <span style={{ color: '#d8c49a' }}>NEPAL</span>
        </a>
      </div>
      <nav aria-label="Primary" style={{ display: 'flex', gap: 'clamp(16px,3vw,36px)', fontSize: 13, letterSpacing: '0.12em' }}>
        <a className="sbn-navlink" href="#collection">COLLECTION</a>
        <a className="sbn-navlink" href="#craft">OUR CRAFT</a>
        <a className="sbn-navlink" href="#faq">FAQ</a>
        <a className="sbn-navlink" href="#contact">CONTACT</a>
      </nav>
      <a className="sbn-btn-gold-line" href={IG_URL} target="_blank" rel="noreferrer" aria-label={`Order on Instagram — @${IG_HANDLE}`} style={{ fontSize: 12, letterSpacing: '0.1em', padding: '10px 20px', whiteSpace: 'nowrap' }}>ORDER ON INSTAGRAM</a>
    </header>
  );
}
