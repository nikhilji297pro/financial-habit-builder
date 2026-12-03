'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { CURRENCIES } from '@/lib/constants';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '', phone: '', currency: 'INR' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/api/auth/register', { method: 'POST', body: form });
      router.push('/login');
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>Create your account</h1>
        <p className="sub">Start building better financial habits today.</p>
        {error && <div className="error">{error}</div>}
        <form onSubmit={submit}>
          <div className="field"><label>Full name</label>
            <input required value={form.fullName} onChange={set('fullName')} placeholder="Your name" /></div>
          <div className="field"><label>Email address</label>
            <input type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" /></div>
          <div className="field"><label>Password (min 8 chars, letter + number)</label>
            <input type="password" required value={form.password} onChange={set('password')} /></div>
          <div className="field"><label>Confirm password</label>
            <input type="password" required value={form.confirmPassword} onChange={set('confirmPassword')} /></div>
          <div className="field"><label>Phone (optional)</label>
            <input value={form.phone} onChange={set('phone')} placeholder="9876543210" /></div>
          <div className="field"><label>Preferred currency</label>
            <select value={form.currency} onChange={set('currency')}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></div>
          <button className="btn" style={{ width: '100%' }} disabled={busy}>{busy ? 'Creating…' : 'Create Account'}</button>
        </form>
        <p style={{ fontSize: 14, marginTop: 16 }}>Already registered? <Link href="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
