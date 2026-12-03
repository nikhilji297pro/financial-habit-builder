'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { SUGGESTED_HABITS } from '@/lib/constants';

const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const blank = { name: '', description: '', frequency: 'daily', startDate: localDate(), reminderTime: '', targetAmount: '' };

export default function HabitsPage() {
  const [habits, setHabits] = useState([]);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [history, setHistory] = useState({}); // habitId -> completions
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const notified = useRef(new Set());

  const load = useCallback(() => {
    setError('');
    api('/api/habits').then((d) => { setHabits(d.habits); setLoading(false); }).catch((e) => { setError(e.message); setLoading(false); });
  }, []);
  useEffect(load, [load]);

  // Optional browser notifications: a pending habit with a reminder time pops
  // up while this page is open (once per habit per recurrence period).
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const check = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      for (const h of habits) {
        if (!h.reminder_time || h.doneThisPeriod) continue;
        const key = `${h.id}-${h.currentPeriodKey}`;
        if (h.reminder_time <= hhmm && !notified.current.has(key)) {
          notified.current.add(key);
          new Notification('Financial habit reminder', { body: `${h.name} is still pending for this ${h.frequency} period.` });
        }
      }
    };
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, [habits]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(''); setMsg('');
    const body = { ...form, targetAmount: form.targetAmount === '' ? null : form.targetAmount };
    try {
      if (editId) await api(`/api/habits/${editId}`, { method: 'PUT', body });
      else await api('/api/habits', { method: 'POST', body });
      setForm(blank); setEditId(null); setMsg('Habit saved.'); load();
    } catch (err) { setError(err.message); }
  }

  async function addSuggested(s) {
    setError('');
    try {
      await api('/api/habits', { method: 'POST', body: { name: s.name, description: s.description, frequency: s.frequency, startDate: localDate() } });
      setMsg(`Added “${s.name}”.`); load();
    } catch (err) { setError(err.message); }
  }

  async function toggleComplete(h) {
    try {
      const d = await api(`/api/habits/${h.id}/complete`, { method: 'POST' });
      setError('');
      setMsg(d.completed ? `✅ “${h.name}” marked complete for this ${h.frequency === 'daily' ? 'day' : h.frequency === 'weekly' ? 'week' : 'month'}. Streak: 🔥 ${d.currentStreak}` : `Undid completion for “${h.name}”.`);
      load();
    } catch (e) { setError(e.message); }
  }

  async function toggleHistory(h) {
    if (history[h.id]) { const n = { ...history }; delete n[h.id]; setHistory(n); return; }
    try {
      const d = await api(`/api/habits/${h.id}/history`);
      setHistory({ ...history, [h.id]: d.history });
    } catch (e) { setError(e.message); }
  }

  async function remove(h) {
    if (!confirm(`Delete habit “${h.name}” and its history?`)) return;
    try { await api(`/api/habits/${h.id}`, { method: 'DELETE' }); setError(''); load(); }
    catch (e) { setError(e.message); }
  }

  function edit(h) {
    setEditId(h.id);
    setForm({ name: h.name, description: h.description || '', frequency: h.frequency, startDate: String(h.start_date).slice(0, 10), reminderTime: h.reminder_time || '', targetAmount: h.target_amount || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div>
      <div className="topbar"><h1>🔥 Financial Habit Tracker</h1></div>
      {error && <div className="error">{error}</div>}
      {msg && <div className="success">{msg}</div>}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{editId ? 'Edit Habit' : 'Create a Habit'}</h3>
        <form onSubmit={submit}>
          <div className="form-grid">
            <div><label>Habit name</label><input required value={form.name} onChange={set('name')} placeholder="e.g. Save ₹100 daily" /></div>
            <div><label>Frequency</label>
              <select value={form.frequency} onChange={set('frequency')}>
                <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
              </select></div>
            <div><label>Start date</label><input type="date" value={form.startDate} onChange={set('startDate')} /></div>
            <div><label>Reminder time (optional)</label><input type="time" value={form.reminderTime} onChange={set('reminderTime')} /></div>
            <div><label>Target amount (optional)</label><input type="number" min="0" step="0.01" value={form.targetAmount} onChange={set('targetAmount')} /></div>
            <div><label>Description</label><input value={form.description} onChange={set('description')} /></div>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn">{editId ? 'Save Changes' : 'Create Habit'}</button>
            {editId && <button type="button" className="btn secondary" onClick={() => { setEditId(null); setForm(blank); }}>Cancel</button>}
          </div>
        </form>
        <p style={{ fontSize: 13, color: '#64748B', marginBottom: 6 }}>💡 Enable browser reminders for habits with a reminder time (shown while this page is open):</p>
        <button className="btn secondary small" onClick={async () => {
          if (!('Notification' in window)) return alert('This browser does not support notifications.');
          const p = await Notification.requestPermission();
          alert(p === 'granted' ? 'Notifications enabled! Pending reminders pop up while the Habit Tracker page is open.' : 'Notification permission was not granted.');
        }}>Enable Browser Notifications</button>
      </div>

      <h2 className="section-title">Suggested Habits — one click to add</h2>
      <div className="row">
        {SUGGESTED_HABITS.map((s) => (
          <button key={s.name} className="btn secondary small" onClick={() => addSuggested(s)}>+ {s.name} ({s.frequency})</button>
        ))}
      </div>

      <h2 className="section-title">My Habits</h2>
      {loading && <p style={{ color: '#64748B' }}>Loading habits…</p>}
      {!loading && habits.length === 0 && <div className="card empty">No habits yet — create one above or pick a suggestion.</div>}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(300px,100%),1fr))' }}>
        {habits.map((h) => (
          <div className="card" key={h.id}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b>{h.name}</b>
              <span className="badge">{h.frequency}</span>
            </div>
            {h.description && <div style={{ fontSize: 13.5, color: '#64748B', marginTop: 4 }}>{h.description}</div>}
            <div style={{ fontSize: 14, marginTop: 10, lineHeight: 1.9 }}>
              🔥 Current streak: <b>{h.currentStreak}</b> · Best: <b>{h.bestStreak}</b><br />
              ✅ Completion rate: <b>{h.completionRate}%</b> ({h.completedPeriods}/{h.totalPeriods} periods)<br />
              Status this period: <b className={h.doneThisPeriod ? 'pos' : 'warn'}>{h.doneThisPeriod ? 'Completed' : 'Pending'}</b>
            </div>
            <div className="progress" style={{ margin: '8px 0' }}><div style={{ width: `${h.completionRate}%` }} /></div>
            <div className="row" style={{ marginTop: 8 }}>
              <button className={`btn small ${h.doneThisPeriod ? 'secondary' : ''}`} onClick={() => toggleComplete(h)}>
                {h.doneThisPeriod ? '↩ Undo completion' : '✓ Mark complete'}
              </button>
              <button className="btn secondary small" onClick={() => toggleHistory(h)}>History</button>
              <button className="btn secondary small" onClick={() => edit(h)}>Edit</button>
              <button className="btn danger small" onClick={() => remove(h)}>Delete</button>
            </div>
            {history[h.id] && (
              <div style={{ marginTop: 10, fontSize: 13.5 }}>
                {history[h.id].length === 0 ? 'No completions recorded yet.' :
                  history[h.id].map((c) => <div key={c.id} style={{ padding: '3px 0', borderTop: '1px solid #F1F5F9' }}>✅ {fmtDate(c.completion_date)} <span style={{ color: '#64748B' }}>(period: {c.period_key})</span></div>)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
