// Item detail + ordering, rendered as an overlay route at /product/:id on top of
// the home page. Closing navigates back to the storefront.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { priceOf } from '../lib/pricing';
import { fmt } from '../lib/format';
import { IG_HANDLE, WA_URL } from '../constants';
import { absImage, applyHead, siteUrl } from '../lib/head';
import { breadcrumbLd, productDescription, productLd, productTitle } from '../lib/seo';
import type { Item } from '../types';

export default function ItemModal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { items, images, rate } = useCatalog();

  const item = items.find((x) => x.id === id);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);

  const close = () => navigate('/');

  // reset selection when the item changes; default to its first size
  useEffect(() => {
    if (item) { setSize(item.sizes[0]); setQty(1); setCopied(false); }
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // lock body scroll + close on Escape while open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // /product/:id is a real, shareable, indexable URL — order messages paste it
  // into WhatsApp and Instagram. /api/render already served the correct head for
  // the initial load; this keeps it correct across in-app navigation and once
  // the live catalog and silver rate have arrived.
  useEffect(() => {
    if (!item) return;
    const image = absImage(images['modal-photo-' + item.id] || images['photo-' + item.id]) || siteUrl('/og-cover.jpg');
    const origin = siteUrl('');
    applyHead({
      title: productTitle(item),
      description: productDescription(item, rate),
      canonical: siteUrl('/product/' + item.id),
      image,
      type: 'product',
      jsonLd: [productLd(item, rate, origin, image), breadcrumbLd(item, origin)],
    });
  }, [item, images, rate]);

  if (!item) return null;

  function orderMessage(it: Item) {
    const link = location.origin + '/product/' + it.id;
    return 'Namaste! I would like to order:\n' +
      `• ${it.name} (${it.purity ?? 92.5}% sterling, ${it.weight}g)\n` +
      `• Size: ${size}  ·  Qty: ${qty}\n` +
      `• Price: NPR ${fmt(priceOf(it, rate) * qty)}\n` +
      'Item link: ' + link;
  }
  function copyMessage() {
    if (!navigator.clipboard?.writeText) return Promise.reject();
    return navigator.clipboard.writeText(orderMessage(item!)).then(() => setCopied(true));
  }
  function orderInstagram() {
    // Instagram can't pre-fill DM text — copy the message (best effort) so the
    // customer can paste it into the DM thread we open.
    setCopied(false);
    copyMessage().catch(() => {});
    window.open('https://ig.me/m/' + IG_HANDLE, '_blank');
  }
  function orderWhatsApp() {
    window.open(WA_URL + '?text=' + encodeURIComponent(orderMessage(item!)), '_blank');
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(12px,3vw,32px)' }}>
      <div onClick={close} style={{ position: 'absolute', inset: 0, background: 'rgba(6,5,4,0.78)', backdropFilter: 'blur(4px)', animation: 'sbn-fade .2s ease both' }} />
      <div role="dialog" aria-modal="true" aria-labelledby="sbn-item-title" style={{ position: 'relative', width: 880, maxWidth: '100%', maxHeight: 'calc(100vh - 64px)', overflowY: 'auto', overflowX: 'hidden', background: '#141210', border: '1px solid #3a342a', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,320px),1fr))', animation: 'sbn-rise .3s ease both' }}>
        <button type="button" className="sbn-x" onClick={close} aria-label="Close" style={{ position: 'absolute', top: 12, right: 14, zIndex: 3, fontSize: 20, padding: '2px 8px' }}>✕</button>

        {/* left: product information, above the photo */}
        <div style={{ alignSelf: 'start', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: 'clamp(24px,4vw,40px) clamp(24px,4vw,40px) 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 id="sbn-item-title" style={{ margin: 0, fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(28px,3.2vw,34px)', lineHeight: 1.1, fontWeight: 500, paddingRight: 28 }}>{item.name}</h2>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: '#a89e8c' }}>{item.desc}</p>
          </div>
          <div style={{ position: 'relative', height: 'clamp(300px,38vw,480px)' }}>
            <ImageSlot
              id={'modal-photo-' + item.id}
              src={images['modal-photo-' + item.id] || images['photo-' + item.id]}
              placeholder={item.name + ' — large photo'}
              alt={`${item.name} — handcrafted ${item.purity ?? 92.5}% sterling silver bracelet, about ${item.weight}g`}
              priority
            />
          </div>
        </div>

        {/* right: selection + ordering */}
        <div style={{ padding: 'clamp(24px,4vw,40px) clamp(24px,4vw,40px) 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 1, background: '#26221c', border: '1px solid #26221c' }}>
              {([['PURITY', (item.purity ?? 92.5) + '%', true], ['WEIGHT', '≈ ' + item.weight + ' g', false], ['PRICE', 'NPR ' + fmt(priceOf(item, rate)), true]] as [string, string, boolean][]).map(([label, val, gold]) => (
                <div key={label} style={{ background: '#141210', padding: '12px 14px' }}>
                  <div style={{ fontSize: 10, letterSpacing: '0.16em', color: '#6f6858', marginBottom: 5 }}>{label}</div>
                  <div style={{ fontSize: 14, color: gold ? '#d8c49a' : undefined }}>{val}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 11, lineHeight: 1.6, color: '#6f6858' }}>Weight is approximate — each piece is handmade, so it varies slightly. The price is calculated on the day's silver rate and can change with the final weight and the size you choose. We confirm the exact price before delivery.</div>
          </div>
          <div>
            <div style={{ fontSize: 10, letterSpacing: '0.16em', color: '#6f6858', marginBottom: 8 }}>SIZE</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {item.sizes.map((s) => (
                <button key={s} type="button" onClick={() => setSize(s)} aria-pressed={s === size} style={{
                  cursor: 'pointer', padding: '9px 18px', fontSize: 13, letterSpacing: '0.06em',
                  border: '1px solid ' + (s === size ? '#d8c49a' : '#3a342a'),
                  color: s === size ? '#171410' : '#a89e8c',
                  background: s === size ? '#d8c49a' : 'transparent',
                  fontWeight: s === size ? 600 : 400,
                }}>{s}</button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ fontSize: 10, letterSpacing: '0.16em', color: '#6f6858' }}>QTY</div>
            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #3a342a' }}>
              <button type="button" className="sbn-qty" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" style={{ padding: '8px 15px', fontSize: 15 }}>−</button>
              <div style={{ padding: '8px 6px', minWidth: 24, textAlign: 'center', fontSize: 14 }}>{qty}</div>
              <button type="button" className="sbn-qty" onClick={() => setQty((q) => Math.min(9, q + 1))} aria-label="Increase quantity" style={{ padding: '8px 15px', fontSize: 15 }}>+</button>
            </div>
            <div style={{ fontSize: 13, color: '#a89e8c' }}>Total <span style={{ color: '#d8c49a' }}>NPR {fmt(priceOf(item, rate) * qty)}</span></div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
            {/* order message preview, shown above the order buttons */}
            <div style={{ border: '1px solid #26221c', background: '#0f0e0c' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 12px', borderBottom: '1px solid #26221c' }}>
                <div style={{ fontSize: 10, letterSpacing: '0.16em', color: '#6f6858' }}>YOUR ORDER MESSAGE</div>
                <button type="button" onClick={() => copyMessage().catch(() => {})} style={{ fontSize: 10, letterSpacing: '0.12em', color: '#d8c49a', border: '1px solid #3a342a', padding: '5px 10px' }}>{copied ? 'COPIED ✓' : 'COPY'}</button>
              </div>
              <div style={{ padding: 12, fontSize: 12, lineHeight: 1.7, color: '#ece8e1', whiteSpace: 'pre-wrap', wordBreak: 'break-word', userSelect: 'text' }}>{orderMessage(item)}</div>
            </div>
            <button type="button" className="sbn-btn-gold" onClick={orderInstagram} style={{ textAlign: 'center', padding: '15px 20px', fontSize: 13, letterSpacing: '0.1em', fontWeight: 600 }}>PLACE ORDER · INSTAGRAM DM</button>
            <button type="button" className="sbn-btn-line" onClick={orderWhatsApp} style={{ textAlign: 'center', padding: '15px 20px', fontSize: 13, letterSpacing: '0.1em' }}>PLACE ORDER · WHATSAPP</button>
            <div style={{ textAlign: 'center', fontSize: 11, color: '#6f6858', lineHeight: 1.6 }}>WhatsApp opens with this message pre-filled. Instagram opens the DM — paste the copied message. We confirm price, size and delivery by reply.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
