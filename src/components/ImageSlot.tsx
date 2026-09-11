import { useRef, useState } from 'react';

// Downscale + re-encode a picked file to a dataURL small enough to POST.
// Raw phone photos / scans are several MB; their base64 easily exceeds Vercel's
// request-body limit and the upload 500s. We cap the longest side and re-encode
// (JPEG for photos, PNG kept for transparency) so the payload stays small.
const MAX_DIM = 1600;
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode failed'));
      img.onload = () => {
        const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('no canvas context'));
        ctx.drawImage(img, 0, 0, w, h);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

// Image slot backed by shared storage. Shows `src` (a public Blob URL from the
// catalog doc). When `editable` (admin logged in), drag-drop or click uploads
// via /api/upload and the new URL is saved to the shared catalog.
interface ImageSlotProps {
  id: string;
  src?: string;
  /** Editor-facing hint shown in the empty slot. */
  placeholder?: string;
  /** Real alt text for the rendered photo. Falls back to `placeholder`, but
   *  storefront slots should always pass a descriptive one — alt text is what
   *  image search and answer engines read. Pass '' for purely decorative art. */
  alt?: string;
  /** Above-the-fold images (hero, logo) load eagerly: lazy-loading the LCP
   *  image measurably delays it, and Core Web Vitals are a ranking signal. */
  priority?: boolean;
  fit?: 'cover' | 'contain';
  circle?: boolean;
  editable?: boolean;
  onUpload?: (id: string, dataUrl: string) => Promise<void> | void;
}

export default function ImageSlot({ id, src, placeholder, alt, priority = false, fit = 'cover', circle = false, editable = false, onUpload }: ImageSlotProps) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = async (file: File | null | undefined) => {
    if (!file || !file.type.startsWith('image/') || !onUpload) return;
    setBusy(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      await onUpload(id, dataUrl);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', borderRadius: circle ? '50%' : 0, overflow: 'hidden' }}
      onDragOver={editable ? (e) => { e.preventDefault(); setOver(true); } : undefined}
      onDragLeave={editable ? () => setOver(false) : undefined}
      onDrop={editable ? (e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); } : undefined}
    >
      {src ? (
        <img
          src={src}
          alt={alt ?? placeholder ?? ''}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          style={{ width: '100%', height: '100%', objectFit: fit, display: 'block' }}
        />
      ) : (
        <div style={{
          width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'default',
          background: 'repeating-linear-gradient(45deg,#181510,#181510 14px,#141210 14px,#141210 28px)',
          outline: over ? '1px dashed #d8c49a' : 'none', outlineOffset: -6,
        }}>
          {placeholder && (
            <span style={{ fontFamily: 'ui-monospace,Menlo,monospace', fontSize: 11, color: '#6f6858', background: '#0d0c0a', padding: '5px 10px', border: '1px dashed #3a342a', textAlign: 'center', maxWidth: '80%' }}>
              {busy ? 'uploading…' : placeholder}
            </span>
          )}
        </div>
      )}
      {editable && (
        <div
          onClick={() => inputRef.current && inputRef.current.click()}
          style={{ position: 'absolute', right: 8, bottom: 8, fontSize: 10, letterSpacing: '0.1em', background: 'rgba(13,12,10,0.85)', color: '#d8c49a', border: '1px solid #3a342a', padding: '4px 8px', cursor: 'pointer' }}
        >
          {busy ? 'UPLOADING…' : src ? 'REPLACE' : 'UPLOAD'}
        </div>
      )}
      {editable && <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => load(e.target.files?.[0])} />}
    </div>
  );
}
