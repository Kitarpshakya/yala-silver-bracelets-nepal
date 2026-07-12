// Item detail + ordering, rendered as an overlay route at /product/:id on top of
// the home page. Closing navigates back to the storefront.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';
import { priceOf } from '../lib/pricing';
import { fmt } from '../lib/format';
import { IG_HANDLE, WA_URL } from '../constants';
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
      <div style={{ position: 'relative', width: 880, maxWidth: '100%', maxHeight: 'calc(100vh - 64px)', overflowY: 'auto', overflowX: 'hidden', background: '#141210', border: '1px solid #3a342a', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,320px),1fr))', animation: 'sbn-rise .3s ease both' }}>
        <div className="sbn-x" onClick={close} style={{ position: 'absolute', top: 12, right: 14, zIndex: 3, fontSize: 20, padding: '2px 8px' }}>✕</div>

        {/* left: product information, above the photo */}
        <div style={{ alignSelf: 'start', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: 'clamp(24px,4vw,40px) clamp(24px,4vw,40px) 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(28px,3.2vw,34px)', lineHeight: 1.1, fontWeight: 500, paddingRight: 28 }}>{item.name}</div>
            <div style={{ fontSize: 14, lineHeight: 1.7, color: '#a89e8c' }}>{item.desc}</div>
          </div>
          <div style={{ position: 'relative', height: 'clamp(300px,38vw,480px)' }}>
            <ImageSlot id={'modal-photo-' + item.id} src={images['modal-photo-' + item.id] || images['photo-' + item.id]} placeholder={item.name + ' — large photo'} />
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
                <div key={s} onClick={() => setSize(s)} style={{
                  cursor: 'pointer', padding: '9px 18px', fontSize: 13, letterSpacing: '0.06em',
                  border: '1px solid ' + (s === size ? '#d8c49a' : '#3a342a'),
                  color: s === size ? '#171410' : '#a89e8c',
                  background: s === size ? '#d8c49a' : 'transparent',
                  fontWeight: s === size ? 600 : 400,
                }}>{s}</div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ fontSize: 10, letterSpacing: '0.16em', color: '#6f6858' }}>QTY</div>
            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #3a342a' }}>
              <div className="sbn-qty" onClick={() => setQty((q) => Math.max(1, q - 1))} style={{ padding: '8px 15px', fontSize: 15 }}>−</div>
              <div style={{ padding: '8px 6px', minWidth: 24, textAlign: 'center', fontSize: 14 }}>{qty}</div>
              <div className="sbn-qty" onClick={() => setQty((q) => Math.min(9, q + 1))} style={{ padding: '8px 15px', fontSize: 15 }}>+</div>
            </div>
            <div style={{ fontSize: 13, color: '#a89e8c' }}>Total <span style={{ color: '#d8c49a' }}>NPR {fmt(priceOf(item, rate) * qty)}</span></div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
            {/* order message preview, shown above the order buttons */}
            <div style={{ border: '1px solid #26221c', background: '#0f0e0c' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 12px', borderBottom: '1px solid #26221c' }}>
                <div style={{ fontSize: 10, letterSpacing: '0.16em', color: '#6f6858' }}>YOUR ORDER MESSAGE</div>
                <div onClick={() => copyMessage().catch(() => {})} style={{ cursor: 'pointer', fontSize: 10, letterSpacing: '0.12em', color: '#d8c49a', border: '1px solid #3a342a', padding: '5px 10px' }}>{copied ? 'COPIED ✓' : 'COPY'}</div>
              </div>
              <div style={{ padding: 12, fontSize: 12, lineHeight: 1.7, color: '#ece8e1', whiteSpace: 'pre-wrap', wordBreak: 'break-word', userSelect: 'text' }}>{orderMessage(item)}</div>
            </div>
            <div className="sbn-btn-gold" onClick={orderInstagram} style={{ cursor: 'pointer', textAlign: 'center', padding: '15px 20px', fontSize: 13, letterSpacing: '0.1em', fontWeight: 600 }}>PLACE ORDER · INSTAGRAM DM</div>
            <div className="sbn-btn-line" onClick={orderWhatsApp} style={{ cursor: 'pointer', textAlign: 'center', padding: '15px 20px', fontSize: 13, letterSpacing: '0.1em' }}>PLACE ORDER · WHATSAPP</div>
            <div style={{ textAlign: 'center', fontSize: 11, color: '#6f6858', lineHeight: 1.6 }}>WhatsApp opens with this message pre-filled. Instagram opens the DM — paste the copied message. We confirm price, size and delivery by reply.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
