import ImageSlot from './ImageSlot';
import { useCatalog } from '../context/CatalogContext';

export default function CraftStory() {
  const { images } = useCatalog();
  return (
    <section id="craft" aria-labelledby="craft-heading" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))', borderTop: '1px solid #26221c', borderBottom: '1px solid #26221c' }}>
      <div style={{ position: 'relative', minHeight: 'clamp(320px,40vw,460px)' }}>
        <ImageSlot
          id="craft-photo"
          src={images['craft-photo']}
          placeholder="workshop / artisan photo"
          alt="A Newar silversmith hand-finishing a sterling silver bracelet in the Kathmandu workshop"
        />
      </div>
      <div style={{ padding: 'clamp(48px,6vw,72px) clamp(20px,4vw,48px)', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22, borderLeft: '1px solid #26221c' }}>
        <p style={{ margin: 0, fontSize: 12, letterSpacing: '0.28em', color: '#d8c49a' }}>OUR CRAFT</p>
        <h2 id="craft-heading" style={{ margin: 0, fontFamily: "'Cormorant Garamond',serif", fontSize: 'clamp(30px,3.6vw,40px)', lineHeight: 1.15, fontWeight: 500, textWrap: 'balance' }}>Three generations of Newar silversmithing</h2>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.8, color: '#a89e8c', maxWidth: 480 }}>Each bracelet begins as raw chaandi, melted and drawn in our Kathmandu workshop. The weaving, engraving and polishing are done entirely by hand — no two pieces are exactly alike.</p>
      </div>
    </section>
  );
}
