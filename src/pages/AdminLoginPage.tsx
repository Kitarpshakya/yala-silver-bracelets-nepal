// Full-page admin login (route: /admin/login). On success, redirects to /admin.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNoIndex } from '../lib/head';

const LOGIN_ERRORS = {
  wrong: 'Wrong password — try again.',
  locked: 'Too many wrong attempts. Wait 15 minutes and try again.',
  unconfigured: 'Admin login is disabled: ADMIN_PASSWORD is not set on the server (Vercel → Settings → Environment Variables).',
  network: "Couldn't reach the server — check your connection and try again.",
};

export default function AdminLoginPage() {
  useNoIndex('Admin login — Yala Silver Bracelet Nepal');
  const { authed, login } = useAuth();
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // already logged in → straight to the CMS
  useEffect(() => { if (authed) navigate('/admin', { replace: true }); }, [authed, navigate]);

  async function submit() {
    setBusy(true);
    const result = await login(pw);
    setBusy(false);
    if (result.ok) navigate('/admin', { replace: true });
    else setError(LOGIN_ERRORS[result.reason]);
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: '#0d0c0a' }}>
      <div style={{ width: 'min(380px,92vw)', background: '#151310', border: '1px solid #3a342a', padding: '36px 32px', display: 'flex', flexDirection: 'column', gap: 16, animation: 'sbn-rise .3s ease both' }}>
        <div style={{ fontSize: 11, letterSpacing: '0.24em', color: '#d8c49a' }}>ADMIN</div>
        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 30 }}>Manage collection</div>
        <div style={{ fontSize: 13, color: '#a89e8c', lineHeight: 1.6 }}>Enter the admin password to edit items, weights and jyala.</div>
        <input
          className="sbn-input"
          type="password"
          value={pw}
          autoFocus
          placeholder="Password"
          onChange={(e) => { setPw(e.target.value); setError(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          style={{ width: '100%', padding: 12, fontSize: 14, letterSpacing: '0.2em' }}
        />
        {error && <div style={{ fontSize: 12, color: '#d88a6a', lineHeight: 1.5 }}>{error}</div>}
        <div className="sbn-btn-gold" onClick={submit} style={{ cursor: 'pointer', textAlign: 'center', padding: 13, fontSize: 12, letterSpacing: '0.14em', fontWeight: 600 }}>{busy ? 'CHECKING…' : 'LOG IN'}</div>
        <Link to="/" className="sbn-x" style={{ textAlign: 'center', fontSize: 11, letterSpacing: '0.14em' }}>← BACK TO SITE</Link>
      </div>
    </div>
  );
}
