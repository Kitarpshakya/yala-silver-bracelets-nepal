const POINTS: [string, string][] = [
  ['92.5% Sterling', "Hallmarked purity — priced transparently on weight and the day's FENEGOSIDA rate."],
  ['Hand-finished', 'Traditional Newar silversmithing, each piece polished by hand.'],
  ['Order by message', 'Tap a piece, place your order — we confirm size and delivery on Instagram or WhatsApp.'],
];

export default function WhyStrip() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 1, background: '#26221c', borderBottom: '1px solid #26221c' }}>
      {POINTS.map(([title, body]) => (
        <div key={title} style={{ background: '#0d0c0a', padding: '44px clamp(24px,4vw,48px)' }}>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, marginBottom: 10, color: '#d8c49a' }}>{title}</div>
          <div style={{ fontSize: 13, lineHeight: 1.7, color: '#a89e8c' }}>{body}</div>
        </div>
      ))}
    </div>
  );
}
