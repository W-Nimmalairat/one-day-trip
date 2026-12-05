'use client';
import { useState } from 'react';
import { logout } from '../lib/api';

export default function LogoutButton({ admin = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function signOut() {
    setBusy(true); setError('');
    try { await logout(admin ? '/admin/login' : '/login'); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  return <><button className="nav-logout" onClick={signOut} disabled={busy}>{busy ? 'กำลังออก…' : 'ออกจากระบบ'}</button>{error && <span className="nav-error" role="alert">{error}</span>}</>;
}
