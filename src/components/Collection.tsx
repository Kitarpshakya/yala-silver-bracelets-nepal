import { useNavigate } from 'react-router-dom';
import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { useAuth } from '../context/AuthContext';
import { priceOf } from '../lib/pricing';
import { fmt } from '../lib/format';

export default function Collection() {
  const { items, images, rate, uploadImage } = useCatalog();
  const { authed } = useAuth();
  const navigate = useNavigate();

  return (
    <div id="collection" style={{ padding: 'clamp(48px,6vw,72px) clamp(20px,4vw,48px)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px 20px', marginBottom: 12 }}>
        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(30px,3.5vw,38px)', fontWeight: 500 }}>The collection</div>
        <div style={{ fontSize: 12, letterSpacing: '0.14em', color: '#6f6858' }}>TAP A PIECE FOR DETAILS &amp; ORDERING</div>
      </div>
      <div style={{ fontSize: 14, color: '#a89e8c', maxWidth: 520, lineHeight: 1.7, marginBottom: 40 }}>All pieces are hallmarked 92.5% sterling. Prices follow weight and today's rate — confirm on message before delivery.</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))', gap: '32px 24px' }}>
        {items.map((it) => (
          <div key={it.id} className="sbn-card" onClick={() => navigate('/product/' + it.id)} style={{ display: 'flex', flexDirection: 'column', gap: 14, cursor: 'pointer', paddingBottom: 8 }}>
            <div style={{ aspectRatio: '4/5', position: 'relative', overflow: 'hidden' }}>
              <ImageSlot id={'photo-' + it.id} src={images['photo-' + it.id]} placeholder={it.name + ' photo'} editable={authed} onUpload={uploadImage} />
            </div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 21 }}>{it.name}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#a89e8c' }}>{it.purity ?? 92.5}% · {it.weight}g</span>
              <span style={{ color: '#d8c49a' }}>NPR {fmt(priceOf(it, rate))}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
