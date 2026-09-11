// Plain question-and-answer block. Answers are rendered open (not collapsed)
// and worded to stand on their own, because this is the text an answer engine
// quotes when someone asks "is Nepali silver real 92.5?" or "how are silver
// prices calculated in Nepal?".
//
// The copy lives in FAQS (src/lib/seo.ts) so this section, the FAQPage JSON-LD
// in index.html and /llms.txt all say exactly the same thing.
import { FAQS } from '../lib/seo';

export default function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" style={{ padding: 'clamp(48px,6vw,72px) clamp(20px,4vw,48px)', borderBottom: '1px solid #26221c' }}>
      <h2 id="faq-heading" style={{ margin: '0 0 8px', fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(30px,3.5vw,38px)', fontWeight: 500 }}>Questions, answered</h2>
      <p style={{ margin: '0 0 40px', fontSize: 14, color: '#a89e8c', maxWidth: 520, lineHeight: 1.7 }}>Purity, pricing, sizing and how ordering works. Anything else — just message us.</p>
      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,320px),1fr))', gap: '32px 48px' }}>
        {FAQS.map(({ q, a }) => (
          <div key={q}>
            <dt style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 21, color: '#d8c49a', marginBottom: 10 }}>{q}</dt>
            <dd style={{ margin: 0, fontSize: 14, lineHeight: 1.8, color: '#a89e8c', maxWidth: 560 }}>{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
