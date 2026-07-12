import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { useAuth } from '../context/AuthContext';
import { IG_HANDLE, IG_URL } from '../constants';

export default function InstagramStrip() {
  const { images, uploadImage } = useCatalog();
  const { authed } = useAuth();
  return (
    <div style={{ padding: 'clamp(44px,6vw,64px) clamp(20px,4vw,48px)', borderBottom: '1px solid #26221c' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px 20px', marginBottom: 28 }}>
        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(26px,3vw,30px)', fontWeight: 500 }}>From our Instagram</div>
        <a href={IG_URL} target="_blank" rel="noreferrer" style={{ fontSize: 12, letterSpacing: '0.14em', whiteSpace: 'nowrap' }}>@{IG_HANDLE} →</a>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))', gap: 10 }}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} style={{ aspectRatio: '1/1', position: 'relative' }}>
            <ImageSlot id={'ig-' + n} src={images['ig-' + n]} placeholder="IG post" editable={authed} onUpload={uploadImage} />
          </div>
        ))}
      </div>
    </div>
  );
}
