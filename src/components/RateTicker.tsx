import { useCatalog } from '../context/CatalogContext';
import { fmt } from '../lib/format';

export default function RateTicker() {
  const { rate } = useCatalog();
  return (
    <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '6px 32px', padding: '9px 24px', background: '#151310', borderBottom: '1px solid #26221c', fontSize: 12, letterSpacing: '0.08em', color: '#a89e8c' }}>
      <span style={{ whiteSpace: 'nowrap' }}>SILVER TODAY</span>
      <span style={{ color: '#d8c49a', whiteSpace: 'nowrap' }}>NPR {fmt(rate.tola)} / tola</span>
      <span style={{ color: '#d8c49a', whiteSpace: 'nowrap' }}>NPR {rate.tenGram.toLocaleString('en-IN')} / 10g</span>
    </div>
  );
}
