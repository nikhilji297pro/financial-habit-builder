'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await api('/api/auth/login', { method: 'POST', body: form });
      router.push('/dashboard');
    } catch (err) { setError(err.message); setBusy(false); }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>💰 Financial Habit Builder</h1>
        <p className="sub">Sign in to track your money, habits and wealth growth.</p>
        {error && <div className="error">{error}</div>}
        <form onSubmit={submit}>
          <div className="field"><label>Email address</label>
            <input type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" /></div>
          <div className="field"><label>Password</label>
            <input type="password" required value={form.password} onChange={set('password')} placeholder="••••••••" /></div>
          <button className="btn" style={{ width: '100%' }} disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
        </form>
        <p style={{ fontSize: 14, marginTop: 16 }}>New here? <Link href="/register">Create an account</Link></p>
        <div className="demo-box">
          <strong>Demo accounts (for evaluation)</strong><br />
          👤 Demo user — <b>demo@habit.app</b> / <b>Demo@123</b><br />
          🛡️ Admin — <b>admin@habit.app</b> / <b>Admin@123</b><br />
          <span style={{ color: '#64748B' }}>Demo data is fictional sample data.</span>
        </div>
      </div>
    </div>
  );
}
