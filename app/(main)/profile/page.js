'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useUser } from '@/components/UserContext';
import { fmtDate } from '@/lib/format';
import { CURRENCIES } from '@/lib/constants';

export default function ProfilePage() {
  const user = useUser();
  const [form, setForm] = useState({ fullName: user.fullName, phone: user.phone || '', currency: user.currency });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function saveProfile(e) {
    e.preventDefault(); setError(''); setMsg('');
    try {
      await api('/api/profile', { method: 'PUT', body: form });
      await user.refresh(); // apply the new name/currency everywhere immediately
      setMsg('Profile updated. Your preferred currency is now active across the app.');
    } catch (err) { setError(err.message); }
  }

  async function changePassword(e) {
    e.preventDefault(); setError(''); setMsg('');
    if (!confirm('Change your password now?')) return;
    try {
      await api('/api/profile/change-password', { method: 'POST', body: pw });
      setPw({ currentPassword: '', newPassword: '' });
      setMsg('Password changed successfully.');
    } catch (err) { setError(err.message); }
  }

  return (
    <div>
      <div className="topbar"><h1>⚙️ Profile & Settings</h1></div>
      {error && <div className="error">{error}</div>}
      {msg && <div className="success">{msg}</div>}

      <div className="card" style={{ maxWidth: 560 }}>
        <h3 style={{ marginTop: 0 }}>Personal Details</h3>
        <p style={{ fontSize: 14, color: '#64748B' }}>
          Email: <b>{user.email}</b> · Role: <b>{user.role}</b> · Member since: <b>{fmtDate(user.createdAt)}</b>
        </p>
        <form onSubmit={saveProfile}>
          <div className="field"><label>Full name</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
          <div className="field"><label>Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="field"><label>Preferred currency</label>
            <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></div>
          <button className="btn">Save Profile</button>
        </form>
      </div>

      <div className="card" style={{ maxWidth: 560, marginTop: 18 }}>
        <h3 style={{ marginTop: 0 }}>Change Password</h3>
        <form onSubmit={changePassword}>
          <div className="field"><label>Current password</label>
            <input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div className="field"><label>New password (min 8 chars, letter + number)</label>
            <input type="password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <button className="btn">Change Password</button>
        </form>
      </div>

      <div className="card" style={{ maxWidth: 560, marginTop: 18 }}>
        <h3 style={{ marginTop: 0 }}>Reminders</h3>
        <p style={{ fontSize: 14, color: '#64748B' }}>
          Habit reminder times are set per habit on the Habit Tracker page. In-app motivational
          messages appear on your dashboard based on your real activity (streaks, goal progress, budgets).
        </p>
      </div>
    </div>
  );
}
