'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';

export default function FeedbackPage() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ subject: '', message: '' });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setError('');
    api('/api/feedback').then((d) => { setList(d.feedback); setLoading(false); }).catch((e) => { setError(e.message); setLoading(false); });
  }, []);
  useEffect(load, [load]);

  async function submit(e) {
    e.preventDefault(); setError(''); setMsg('');
    try {
      await api('/api/feedback', { method: 'POST', body: form });
      setForm({ subject: '', message: '' });
      setMsg('Thank you! Your feedback has been submitted.');
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <div>
      <div className="topbar"><h1>✉️ Feedback & Support</h1></div>
      {error && <div className="error">{error}</div>}
      {msg && <div className="success">{msg}</div>}
      <div className="card" style={{ maxWidth: 640 }}>
        <h3 style={{ marginTop: 0 }}>Send feedback or report a problem</h3>
        <form onSubmit={submit}>
          <div className="field"><label>Subject</label>
            <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Suggestion for the habit tracker" /></div>
          <div className="field"><label>Message</label>
            <textarea required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
          <button className="btn">Submit Feedback</button>
        </form>
      </div>

      <h2 className="section-title">My Submissions</h2>
      {loading && <p style={{ color: '#64748B' }}>Loading feedback…</p>}
      {!loading && list.length === 0 && <div className="card empty">You have not submitted any feedback yet.</div>}
      {list.map((f) => (
        <div className="card" key={f.id} style={{ marginBottom: 10 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>{f.subject}</b>
            <span className={`badge ${f.status === 'resolved' ? 'green' : f.status === 'in-progress' ? 'amber' : ''}`}>{f.status}</span>
          </div>
          <p style={{ fontSize: 14, margin: '6px 0' }}>{f.message}</p>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>{fmtDate(f.created_at)}</div>
        </div>
      ))}
    </div>
  );
}
