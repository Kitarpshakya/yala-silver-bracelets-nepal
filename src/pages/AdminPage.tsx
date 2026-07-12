// Full-page CMS (route: /admin, guarded by RequireAdmin). Replaces the old
// slide-in drawer. Edits persist to shared storage via the catalog context.
import { Link, useNavigate } from 'react-router-dom';
import ImageSlot from '../components/ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { useAuth } from '../context/AuthContext';
import { perGramOf, priceOf } from '../lib/pricing';
import { fmt } from '../lib/format';

const NUM_FIELDS: [string, 'weight' | 'purity' | 'jyala'][] = [
  ['WEIGHT (G)', 'weight'],
  ['PURITY (%)', 'purity'],
  ['JYALA (NPR)', 'jyala'],
];

// Site-wide image slots (everything on the storefront except per-item photos).
const SITE_SLOTS: { id: string; label: string; ratio: string; circle?: boolean }[] = [
  { id: 'brand-logo', label: 'LOGO', ratio: '1/1', circle: true },
  { id: 'hero-photo', label: 'HERO PHOTO', ratio: '4/3' },
  { id: 'craft-photo', label: 'CRAFT PHOTO', ratio: '4/3' },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: 'ig-' + n, label: 'INSTAGRAM ' + n, ratio: '1/1' })),
];

export default function AdminPage() {
  const { items, images, rate, saveState, addItem, updateItem, deleteItem, uploadImage } = useCatalog();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const perGram = perGramOf(rate);

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0d0c0a' }}>
      {/* header */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '18px clamp(20px,4vw,48px)', borderBottom: '1px solid #26221c', background: 'rgba(13,12,10,0.94)', backdropFilter: 'blur(8px)' }}>
        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26 }}>Manage collection</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link to="/" className="sbn-btn-line" style={{ fontSize: 11, letterSpacing: '0.12em', padding: '9px 16px' }}>VIEW SITE</Link>
          <div onClick={handleLogout} style={{ cursor: 'pointer', fontSize: 10, letterSpacing: '0.12em', color: '#a89e8c', border: '1px solid #3a342a', padding: '9px 14px' }}>LOG OUT</div>
        </div>
      </div>

      {/* rate + save status */}
      <div style={{ padding: '14px clamp(20px,4vw,48px)', borderBottom: '1px solid #26221c', fontSize: 12, color: '#a89e8c', lineHeight: 1.7 }}>
        Today's rate: <span style={{ color: '#d8c49a' }}>NPR {(Math.round(perGram * 100) / 100).toLocaleString('en-IN')} / g</span> · Final price = weight × rate + jyala. Customers only see the final price. Drop an image on any item's placeholder to set its photo.
        {saveState !== 'idle' && (
          <span style={{ marginLeft: 8, color: saveState === 'error' ? '#d88a6a' : '#d8c49a' }}>
            {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved ✓' : 'Save failed — retry'}
          </span>
        )}
      </div>

      {/* site-wide images */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 'clamp(20px,4vw,40px) clamp(20px,4vw,48px) 0' }}>
        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 4 }}>Site images</div>
        <div style={{ fontSize: 12, color: '#6f6858', marginBottom: 20 }}>Logo, homepage photos and the Instagram grid. Drop an image on a slot or use its upload button.</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 16 }}>
          {SITE_SLOTS.map(({ id, label, ratio, circle }) => (
            <div key={id}>
              <div style={{ fontSize: 9, letterSpacing: '0.14em', color: '#6f6858', marginBottom: 4 }}>{label}</div>
              <div style={{ aspectRatio: ratio, position: 'relative', overflow: 'hidden', border: '1px solid #26221c', borderRadius: circle ? '50%' : 0 }}>
                <ImageSlot id={id} src={images[id]} placeholder={label} fit={circle ? 'contain' : 'cover'} circle={circle} editable onUpload={uploadImage} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* item cards */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 'clamp(20px,4vw,40px) clamp(20px,4vw,48px)', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 20 }}>
        {items.map((it) => (
          <div key={it.id} style={{ border: '1px solid #26221c', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, background: '#0f0e0c' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <div style={{ fontSize: 9, letterSpacing: '0.14em', color: '#6f6858', marginBottom: 4 }}>CARD PHOTO</div>
                <div style={{ aspectRatio: '4/5', position: 'relative', overflow: 'hidden', border: '1px solid #26221c' }}>
                  <ImageSlot id={'photo-' + it.id} src={images['photo-' + it.id]} placeholder="card photo" editable onUpload={uploadImage} />
                </div>
              </div>
              <div>
                <div style={{ fontSize: 9, letterSpacing: '0.14em', color: '#6f6858', marginBottom: 4 }}>MODAL PHOTO</div>
                <div style={{ aspectRatio: '4/5', position: 'relative', overflow: 'hidden', border: '1px solid #26221c' }}>
                  <ImageSlot id={'modal-photo-' + it.id} src={images['modal-photo-' + it.id]} placeholder="falls back to card" editable onUpload={uploadImage} />
                </div>
              </div>
            </div>
            <input className="sbn-input" value={it.name} onChange={(e) => updateItem(it.id, 'name', e.target.value)} style={{ padding: '9px 10px', fontFamily: "'Cormorant Garamond',serif", fontSize: 17 }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              {NUM_FIELDS.map(([label, field]) => (
                <div key={field}>
                  <div style={{ fontSize: 9, letterSpacing: '0.14em', color: '#6f6858', marginBottom: 4 }}>{label}</div>
                  <input className="sbn-input" type="number" value={it[field]} onChange={(e) => updateItem(it.id, field, parseFloat(e.target.value) || 0)} style={{ width: '100%', padding: 8, fontSize: 13 }} />
                </div>
              ))}
            </div>
            <div>
              <div style={{ fontSize: 9, letterSpacing: '0.14em', color: '#6f6858', marginBottom: 4 }}>SIZES (COMMA-SEPARATED)</div>
              <input className="sbn-input" defaultValue={(it.sizes || []).join(', ')} onChange={(e) => updateItem(it.id, 'sizes', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} style={{ width: '100%', padding: 8, fontSize: 13 }} />
            </div>
            <div>
              <div style={{ fontSize: 9, letterSpacing: '0.14em', color: '#6f6858', marginBottom: 4 }}>DESCRIPTION</div>
              <textarea className="sbn-input" value={it.desc} rows={4} onChange={(e) => updateItem(it.id, 'desc', e.target.value)} style={{ width: '100%', padding: 8, fontSize: 13, fontFamily: 'Helvetica,Arial,sans-serif', resize: 'vertical', minHeight: 88 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div style={{ fontSize: 12, color: '#a89e8c' }}>{fmt(it.weight * perGram)} + {fmt(it.jyala || 0)} = <span style={{ color: '#d8c49a' }}>NPR {fmt(priceOf(it, rate))}</span></div>
              <div className="sbn-del" onClick={() => deleteItem(it.id)} style={{ fontSize: 10, letterSpacing: '0.12em', border: '1px solid #3a2a24', padding: '6px 12px' }}>DELETE</div>
            </div>
          </div>
        ))}
        <div className="sbn-dashed" onClick={addItem} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120, padding: 13, fontSize: 12, letterSpacing: '0.14em' }}>+ ADD ITEM</div>
      </div>
    </div>
  );
}
