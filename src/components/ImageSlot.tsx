import { useRef, useState } from 'react';

// Image slot backed by shared storage. Shows `src` (a public Blob URL from the
// catalog doc). When `editable` (admin logged in), drag-drop or click uploads
// via /api/upload and the new URL is saved to the shared catalog.
interface ImageSlotProps {
  id: string;
  src?: string;
  placeholder?: string;
  fit?: 'cover' | 'contain';
  circle?: boolean;
  editable?: boolean;
  onUpload?: (id: string, dataUrl: string) => Promise<void> | void;
}

export default function ImageSlot({ id, src, placeholder, fit = 'cover', circle = false, editable = false, onUpload }: ImageSlotProps) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = (file: File | null | undefined) => {
    if (!file || !file.type.startsWith('image/') || !onUpload) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(true);
      try { await onUpload(id, reader.result as string); } finally { setBusy(false); }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', borderRadius: circle ? '50%' : 0, overflow: 'hidden' }}
      onDragOver={editable ? (e) => { e.preventDefault(); setOver(true); } : undefined}
      onDragLeave={editable ? () => setOver(false) : undefined}
      onDrop={editable ? (e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); } : undefined}
      onClick={editable ? () => inputRef.current && inputRef.current.click() : undefined}
    >
      {src ? (
        <img src={src} alt={placeholder || ''} style={{ width: '100%', height: '100%', objectFit: fit, display: 'block' }} />
      ) : (
        <div style={{
          width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: editable ? 'pointer' : 'default',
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
      {editable && src && (
        <div style={{ position: 'absolute', right: 8, bottom: 8, fontSize: 10, letterSpacing: '0.1em', background: 'rgba(13,12,10,0.85)', color: '#d8c49a', border: '1px solid #3a342a', padding: '4px 8px', cursor: 'pointer' }}>
          {busy ? 'UPLOADING…' : 'REPLACE'}
        </div>
      )}
      {editable && <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => load(e.target.files?.[0])} />}
    </div>
  );
}
