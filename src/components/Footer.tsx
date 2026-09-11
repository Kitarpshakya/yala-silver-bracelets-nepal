import { IG_URL, WA_URL } from '../constants';

export default function Footer() {
  return (
    <footer id="contact" style={{ padding: 'clamp(44px,6vw,64px) clamp(20px,4vw,48px) 48px', display: 'flex', flexDirection: 'column', gap: 40 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
        <p style={{ margin: 0, fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(26px,3vw,32px)', fontStyle: 'italic', color: '#d8c49a', maxWidth: 520 }}>Order by message — we reply within the day.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <a className="sbn-btn-line" href={IG_URL} target="_blank" rel="noreferrer" style={{ fontSize: 12, letterSpacing: '0.14em', padding: '13px 26px' }}>INSTAGRAM DM</a>
          <a className="sbn-btn-line" href={WA_URL} target="_blank" rel="noreferrer" style={{ fontSize: 12, letterSpacing: '0.14em', padding: '13px 26px' }}>WHATSAPP</a>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #26221c', paddingTop: 24, fontSize: 12, letterSpacing: '0.08em', color: '#6f6858', flexWrap: 'wrap', gap: 12 }}>
        <span>YALA SILVER BRACELET NEPAL · LALITPUR</span>
        <span>© 2026</span>
      </div>
    </footer>
  );
}
