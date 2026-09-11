const POINTS: [string, string][] = [
  ['92.5% Sterling', "Hallmarked purity — priced transparently on weight and the day's FENEGOSIDA rate."],
  ['Hand-finished', 'Traditional Newar silversmithing, each piece polished by hand.'],
  ['Order by message', 'Tap a piece, place your order — we confirm size and delivery on Instagram or WhatsApp.'],
];

export default function WhyStrip() {
  return (
    <section aria-labelledby="why-heading" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 1, background: '#26221c', borderBottom: '1px solid #26221c' }}>
      <h2 id="why-heading" className="sbn-vh">Why buy from Yala Silver Bracelet Nepal</h2>
      {POINTS.map(([title, body]) => (
        <div key={title} style={{ background: '#0d0c0a', padding: '44px clamp(24px,4vw,48px)' }}>
          <h3 style={{ margin: '0 0 10px', fontFamily: "'Cormorant Garamond',serif", fontSize: 22, fontWeight: 400, color: '#d8c49a' }}>{title}</h3>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: '#a89e8c' }}>{body}</p>
        </div>
      ))}
    </section>
  );
}
