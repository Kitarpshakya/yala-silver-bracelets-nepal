// Full-page CMS (route: /admin, guarded by RequireAdmin). Item edits are local
// drafts until saved (per-card SAVE or the header's SAVE ALL); image uploads
// and deletes persist immediately via the catalog context.
//
// Built to stay usable at ~50+ items: cards are memoized (they only re-render
// when their own item/photos/dirty flag change — the context callbacks are
// identity-stable), and the collection has name search + an unsaved-only filter.
import { memo, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ImageSlot from '../components/ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { useAuth } from '../context/AuthContext';
import { useNoIndex } from '../lib/head';
import { fetchInstagram } from '../lib/api';
import { perGramOf, priceOf } from '../lib/pricing';
import { fmt } from '../lib/format';
import { IG_HANDLE, IG_URL } from '../constants';
import type { InstagramPost, Item, Rate } from '../types';

const NUM_FIELDS: [string, 'weight' | 'purity' | 'jyala'][] = [
  ['WEIGHT (G)', 'weight'],
  ['PURITY (%)', 'purity'],
  ['JYALA (NPR)', 'jyala'],
];

// Site-wide image slots, minus the Instagram backups (those get their own
// section with the live-feed status).
const SITE_SLOTS: { id: string; label: string; ratio: string; circle?: boolean }[] = [
  { id: 'brand-logo', label: 'LOGO', ratio: '1/1', circle: true },
  { id: 'hero-photo', label: 'HERO PHOTO', ratio: '4/3' },
  { id: 'craft-photo', label: 'CRAFT PHOTO', ratio: '4/3' },
  { id: 'shop-photo', label: 'SHOP PHOTO', ratio: '4/3' },
];

const LABEL: React.CSSProperties = { fontSize: 9, letterSpacing: '0.14em', color: '#6f6858', marginBottom: 4 };

function Section({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px clamp(20px,4vw,48px) 0' }}>
      <div style={{ borderBottom: '1px solid #26221c', paddingBottom: 12, marginBottom: 22 }}>
        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24 }}>{title}</div>
        {sub && <div style={{ fontSize: 12, color: '#6f6858', marginTop: 5, lineHeight: 1.6, maxWidth: 720 }}>{sub}</div>}
      </div>
      {children}
    </div>
  );
}

interface ItemCardProps {
  item: Item;
  dirty: boolean;
  cardSrc?: string;
  modalSrc?: string;
  perGram: number;
  rate: Rate;
  updateItem: (id: string, field: string, value: unknown) => void;
  saveItem: (id: string) => void;
  deleteItem: (id: string) => void;
  discard: (id: string) => void;
  uploadImage: (slotId: string, dataUrl: string) => Promise<void>;
}

// Memoized: with ~50 cards on screen, a keystroke in one card must not
// re-render the other 49 (each holds two images and five inputs).
const ItemCard = memo(function ItemCard({ item: it, dirty, cardSrc, modalSrc, perGram, rate, updateItem, saveItem, deleteItem, discard, uploadImage }: ItemCardProps) {
  function handleDelete() {
    if (!window.confirm(`Delete "${it.name}"? It disappears from the site immediately.`)) return;
    deleteItem(it.id);
  }

  return (
    <div style={{ border: '1px solid ' + (dirty ? '#8a7a55' : '#26221c'), padding: 16, display: 'flex', flexDirection: 'column', gap: 12, background: '#0f0e0c' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div>
          <div style={LABEL}>CARD PHOTO</div>
          <div style={{ aspectRatio: '4/5', position: 'relative', overflow: 'hidden', border: '1px solid #26221c' }}>
            <ImageSlot id={'photo-' + it.id} src={cardSrc} placeholder="card photo" editable onUpload={uploadImage} />
          </div>
        </div>
        <div>
          <div style={LABEL}>MODAL PHOTO</div>
          <div style={{ aspectRatio: '4/5', position: 'relative', overflow: 'hidden', border: '1px solid #26221c' }}>
            <ImageSlot id={'modal-photo-' + it.id} src={modalSrc} placeholder="falls back to card" editable onUpload={uploadImage} />
          </div>
        </div>
      </div>
      <input className="sbn-input" value={it.name} onChange={(e) => updateItem(it.id, 'name', e.target.value)} style={{ padding: '9px 10px', fontFamily: "'Cormorant Garamond',serif", fontSize: 17 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        {NUM_FIELDS.map(([label, field]) => (
          <div key={field}>
            <div style={LABEL}>{label}</div>
            <input className="sbn-input" type="number" value={it[field]} onChange={(e) => updateItem(it.id, field, parseFloat(e.target.value) || 0)} style={{ width: '100%', padding: 8, fontSize: 13 }} />
          </div>
        ))}
      </div>
      <div>
        <div style={LABEL}>SIZES (COMMA-SEPARATED)</div>
        <input className="sbn-input" defaultValue={(it.sizes || []).join(', ')} onChange={(e) => updateItem(it.id, 'sizes', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} style={{ width: '100%', padding: 8, fontSize: 13 }} />
      </div>
      <div>
        <div style={LABEL}>DESCRIPTION</div>
        <textarea className="sbn-input" value={it.desc} rows={4} onChange={(e) => updateItem(it.id, 'desc', e.target.value)} style={{ width: '100%', padding: 8, fontSize: 13, fontFamily: 'Helvetica,Arial,sans-serif', resize: 'vertical', minHeight: 88 }} />
      </div>
      <div style={{ fontSize: 12, color: '#a89e8c' }}>
        {fmt(it.weight * perGram)} + {fmt(it.jyala || 0)} = <span style={{ color: '#d8c49a' }}>NPR {fmt(priceOf(it, rate))}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, borderTop: '1px solid #26221c', paddingTop: 12 }}>
        <div className="sbn-del" onClick={handleDelete} style={{ fontSize: 10, letterSpacing: '0.12em', border: '1px solid #3a2a24', padding: '7px 12px' }}>DELETE</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {dirty && (
            <div onClick={() => discard(it.id)} style={{ cursor: 'pointer', fontSize: 10, letterSpacing: '0.12em', color: '#a89e8c', border: '1px solid #3a342a', padding: '7px 12px' }}>DISCARD</div>
          )}
          {dirty ? (
            <button className="sbn-btn-gold" onClick={() => saveItem(it.id)} style={{ border: 'none', cursor: 'pointer', fontSize: 11, letterSpacing: '0.12em', padding: '8px 18px', fontFamily: 'inherit' }}>SAVE</button>
          ) : (
            <div style={{ fontSize: 10, letterSpacing: '0.12em', color: '#6f6858', border: '1px solid #26221c', padding: '8px 14px' }}>SAVED ✓</div>
          )}
        </div>
      </div>
    </div>
  );
});

export default function AdminPage() {
  useNoIndex('Admin — Yala Silver Bracelet Nepal');
  const { items, images, rate, status, saveState, dirtyIds, reload, addItem, updateItem, deleteItem, saveItem, saveAll, revertItem, uploadImage } = useCatalog();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const perGram = perGramOf(rate);

  // Live Instagram feed status: null = still checking.
  const [igPosts, setIgPosts] = useState<InstagramPost[] | null>(null);
  useEffect(() => { fetchInstagram().then(setIgPosts); }, []);
  const igLive = !!igPosts && igPosts.length > 0;

  // Collection search / unsaved-only filter.
  const [query, setQuery] = useState('');
  const [unsavedOnly, setUnsavedOnly] = useState(false);
  const q = query.trim().toLowerCase();
  const visibleItems = items.filter((it) =>
    (!q || it.name.toLowerCase().includes(q)) && (!unsavedOnly || dirtyIds.includes(it.id)));
  useEffect(() => { if (unsavedOnly && !dirtyIds.length) setUnsavedOnly(false); }, [unsavedOnly, dirtyIds.length]);

  // Bumped on discard to remount a card (the sizes input is uncontrolled).
  // Stable identity so it doesn't defeat the cards' memoization.
  const [revs, setRevs] = useState<Record<string, number>>({});
  const discard = useCallback((id: string) => {
    revertItem(id);
    setRevs((r) => ({ ...r, [id]: (r[id] || 0) + 1 }));
  }, [revertItem]);

  // Don't let unsaved drafts vanish on an accidental tab close / refresh.
  useEffect(() => {
    if (!dirtyIds.length) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirtyIds.length]);

  function handleReload() {
    if (dirtyIds.length && !window.confirm('Reloading discards your unsaved changes. Continue?')) return;
    reload();
  }

  function handleLogout() {
    if (dirtyIds.length && !window.confirm('You have unsaved changes. Log out anyway?')) return;
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0d0c0a', paddingBottom: 60 }}>
      {/* header */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '16px clamp(20px,4vw,48px)', borderBottom: '1px solid #26221c', background: 'rgba(13,12,10,0.94)', backdropFilter: 'blur(8px)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 26 }}>Manage collection</div>
          <div style={{ fontSize: 12, color: '#a89e8c' }}>
            Rate <span style={{ color: '#d8c49a' }}>NPR {(Math.round(perGram * 100) / 100).toLocaleString('en-IN')} / g</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          {saveState !== 'idle' && (
            <span style={{ fontSize: 11, letterSpacing: '0.08em', color: saveState === 'error' ? '#d88a6a' : '#a89e8c' }}>
              {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved ✓' : saveState === 'conflict' ? 'Changed elsewhere — reload' : 'Save failed — retry'}
            </span>
          )}
          {saveState === 'conflict' && (
            <button type="button" className="sbn-btn-line" onClick={handleReload} style={{ cursor: 'pointer', fontSize: 11, letterSpacing: '0.12em', padding: '9px 16px', fontFamily: 'inherit', background: 'transparent' }}>RELOAD</button>
          )}
          {status === 'ok' && dirtyIds.length > 0 && (
            <button className="sbn-btn-gold" onClick={saveAll} style={{ border: 'none', cursor: 'pointer', fontSize: 11, letterSpacing: '0.12em', padding: '10px 18px', fontFamily: 'inherit' }}>
              SAVE ALL ({dirtyIds.length})
            </button>
          )}
          <Link to="/" className="sbn-btn-line" style={{ fontSize: 11, letterSpacing: '0.12em', padding: '9px 16px' }}>VIEW SITE</Link>
          <div onClick={handleLogout} style={{ cursor: 'pointer', fontSize: 10, letterSpacing: '0.12em', color: '#a89e8c', border: '1px solid #3a342a', padding: '9px 14px' }}>LOG OUT</div>
        </div>
      </div>

      {/* Until the saved catalog has been read, the editor stays hidden: saving
          over a catalog we failed to read would replace the real one. */}
      {status !== 'ok' && (
        <div role={status === 'error' ? 'alert' : 'status'} style={{ maxWidth: 1100, margin: '40px auto 0', padding: '0 clamp(20px,4vw,48px)' }}>
          <div style={{ border: '1px solid ' + (status === 'error' ? '#5a3a2a' : '#26221c'), background: '#0f0e0c', padding: '18px 20px', fontSize: 13, lineHeight: 1.7, color: '#a89e8c', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            {status === 'loading' ? (
              <span>Loading the catalog…</span>
            ) : (
              <>
                <span style={{ flex: 1, minWidth: 240 }}>
                  <span style={{ color: '#d88a6a' }}>Couldn't load the saved catalog.</span> Editing is switched off so the live collection can't be overwritten by mistake. Check your connection and retry. (Running <span style={{ color: '#d8c49a' }}>npm run dev</span>? The API only runs under <span style={{ color: '#d8c49a' }}>vercel dev</span>.)
                </span>
                <button type="button" className="sbn-btn-gold" onClick={reload} style={{ border: 'none', cursor: 'pointer', fontSize: 11, letterSpacing: '0.12em', padding: '10px 18px', fontFamily: 'inherit' }}>RETRY</button>
              </>
            )}
          </div>
        </div>
      )}

      {status === 'ok' && <>
      {/* how-it-works strip */}
      <div style={{ padding: '12px clamp(20px,4vw,48px)', borderBottom: '1px solid #26221c', fontSize: 12, color: '#6f6858', lineHeight: 1.7 }}>
        Final price = weight × rate + jyala; customers only see the final price. Text and number edits are drafts — press <span style={{ color: '#d8c49a' }}>SAVE</span> on the card (or SAVE ALL above) to publish them. Image uploads and deletes apply immediately.
      </div>

      {/* site-wide images */}
      <Section title="Site images" sub="Logo and homepage photos. Drop an image on a slot or use its upload button — uploads publish immediately.">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: 16 }}>
          {SITE_SLOTS.map(({ id, label, ratio, circle }) => (
            <div key={id}>
              <div style={LABEL}>{label}</div>
              <div style={{ aspectRatio: ratio, position: 'relative', overflow: 'hidden', border: '1px solid #26221c', borderRadius: circle ? '50%' : 0 }}>
                <ImageSlot id={id} src={images[id]} placeholder={label} fit={circle ? 'contain' : 'cover'} circle={circle} editable onUpload={uploadImage} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Instagram */}
      <Section
        title="Instagram"
        sub={<>The storefront pulls the latest posts from <a href={IG_URL} target="_blank" rel="noreferrer">@{IG_HANDLE}</a> automatically when the live feed is connected. The images below are only a <span style={{ color: '#a89e8c' }}>backup</span>, shown if the feed is down or not set up.</>}
      >
        <div style={{ border: '1px solid #26221c', background: '#0f0e0c', padding: '14px 16px', marginBottom: 22, display: 'flex', alignItems: 'flex-start', gap: 12, fontSize: 12, lineHeight: 1.7 }}>
          <span style={{ marginTop: 5, width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: igPosts === null ? '#6f6858' : igLive ? '#9dba7f' : '#d8a35a' }} />
          {igPosts === null ? (
            <span style={{ color: '#a89e8c' }}>Checking the live feed…</span>
          ) : igLive ? (
            <span style={{ color: '#a89e8c' }}>
              <span style={{ color: '#ece8e1' }}>Live feed connected.</span> The site is currently showing the {igPosts.length} latest posts from @{IG_HANDLE} — new posts appear on the site by themselves (within about an hour), no uploads needed.
            </span>
          ) : (
            <span style={{ color: '#a89e8c' }}>
              <span style={{ color: '#ece8e1' }}>Live feed not connected</span> — the site is showing the backup images below. To connect it, add an <span style={{ color: '#d8c49a' }}>INSTAGRAM_TOKEN</span> (a long-lived Instagram Graph API token for the business account) in Vercel → Settings → Environment Variables; it renews itself daily after that. Note the feed also shows as disconnected when running locally with <span style={{ color: '#d8c49a' }}>npm run dev</span>.
            </span>
          )}
        </div>

        {igLive && igPosts && (
          <div style={{ marginBottom: 22 }}>
            <div style={LABEL}>CURRENTLY LIVE ON THE SITE</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {igPosts.map((p) => (
                <a key={p.id} href={p.permalink} target="_blank" rel="noreferrer" style={{ width: 72, height: 72, display: 'block', border: '1px solid #26221c', overflow: 'hidden' }}>
                  <img src={p.image} alt={p.caption.slice(0, 60) || 'Instagram post'} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </a>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 16, opacity: igLive ? 0.6 : 1 }}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n}>
              <div style={LABEL}>BACKUP {n}</div>
              <div style={{ aspectRatio: '1/1', position: 'relative', overflow: 'hidden', border: '1px solid #26221c' }}>
                <ImageSlot id={'ig-' + n} src={images['ig-' + n]} placeholder={'BACKUP ' + n} editable onUpload={uploadImage} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* item cards */}
      <Section title="Collection" sub="Each card is one bracelet on the site. Edit freely, then press SAVE on the card to publish — unsaved cards are marked in gold.">
        {/* toolbar: search, counts, filters */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
          <input className="sbn-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search items…" style={{ padding: '9px 12px', fontSize: 13, width: 'min(260px, 100%)' }} />
          <div style={{ fontSize: 11, letterSpacing: '0.06em', color: '#6f6858' }}>
            {visibleItems.length === items.length ? `${items.length} items` : `${visibleItems.length} of ${items.length} items`}
            {dirtyIds.length > 0 && <span style={{ color: '#d8c49a' }}> · {dirtyIds.length} unsaved</span>}
          </div>
          {dirtyIds.length > 0 && (
            <div onClick={() => setUnsavedOnly(!unsavedOnly)} style={{ cursor: 'pointer', fontSize: 10, letterSpacing: '0.12em', padding: '7px 12px', border: '1px solid ' + (unsavedOnly ? '#d8c49a' : '#3a342a'), color: unsavedOnly ? '#d8c49a' : '#a89e8c' }}>
              UNSAVED ONLY
            </div>
          )}
          <div style={{ flex: 1 }} />
          <div className="sbn-dashed" onClick={addItem} style={{ padding: '8px 14px', fontSize: 11, letterSpacing: '0.12em' }}>+ ADD ITEM</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 20 }}>
          {!q && !unsavedOnly && (
            <div className="sbn-dashed" onClick={addItem} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120, padding: 13, fontSize: 12, letterSpacing: '0.14em' }}>+ ADD ITEM</div>
          )}
          {visibleItems.map((it) => (
            <ItemCard
              key={it.id + '/' + (revs[it.id] || 0)}
              item={it}
              dirty={dirtyIds.includes(it.id)}
              cardSrc={images['photo-' + it.id]}
              modalSrc={images['modal-photo-' + it.id]}
              perGram={perGram}
              rate={rate}
              updateItem={updateItem}
              saveItem={saveItem}
              deleteItem={deleteItem}
              discard={discard}
              uploadImage={uploadImage}
            />
          ))}
        </div>
        {visibleItems.length === 0 && (
          <div style={{ fontSize: 12, color: '#6f6858', padding: '20px 0' }}>No items match "{query}".</div>
        )}
      </Section>
      </>}
    </div>
  );
}
