import { IG_URL, WA_NUMBER, WA_URL } from '../constants';

export default function VisitShop() {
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
      <div style={{ position: 'relative', minHeight: 'clamp(320px,40vw,440px)', borderTop: '1px solid #26221c' }}>
        <iframe
          title="Map to Yala Silver Bracelet Nepal, Lalitpur"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d221.70254587430549!2d85.32403527479933!3d27.672846999999994!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39eb190066c56617%3A0x5ce25249fd7827d9!2sYala%20Silver%20Bracelet%20Nepal!5e1!3m2!1sen!2snp!4v1783850925889!5m2!1sen!2snp"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, filter: 'grayscale(0.35) brightness(0.92)' }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </section>
  );
}
