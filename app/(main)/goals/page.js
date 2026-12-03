'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useUser } from '@/components/UserContext';
import { fmtMoney, fmtDate } from '@/lib/format';
import { GOAL_CATEGORIES } from '@/lib/constants';

const blank = { name: '', category: 'Emergency Fund', targetAmount: '', initialSaved: '', targetDate: '', description: '' };

export default function GoalsPage() {
  const user = useUser();
  const M = (n) => fmtMoney(n, user.currency);
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [contrib, setContrib] = useState({}); // goalId -> {amount, note}
  const [history, setHistory] = useState({}); // goalId -> contributions
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setError('');
    api('/api/goals').then((d) => { setGoals(d.goals); setLoading(false); }).catch((e) => { setError(e.message); setLoading(false); });
  }, []);
  useEffect(load, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(''); setMsg('');
    try {
      if (editId) {
        const { initialSaved, ...rest } = form;
        await api(`/api/goals/${editId}`, { method: 'PUT', body: rest });
      } else {
        await api('/api/goals', { method: 'POST', body: { ...form, initialSaved: form.initialSaved === '' ? 0 : form.initialSaved } });
      }
      setForm(blank); setEditId(null); setMsg('Goal saved.'); load();
    } catch (err) { setError(err.message); }
  }

  async function addContribution(g) {
    const c = contrib[g.id] || {};
    if (!c.amount) return setError('Enter a contribution amount first.');
    setError('');
    try {
      await api(`/api/goals/${g.id}/contributions`, { method: 'POST', body: { amount: c.amount, note: c.note || null } });
      setContrib({ ...contrib, [g.id]: { amount: '', note: '' } });
      setMsg(`Added ${M(c.amount)} to “${g.name}”.`);
      load(); refreshHistory(g.id);
    } catch (err) { setError(err.message); }
  }

  async function refreshHistory(goalId) {
    try {
      const d = await api(`/api/goals/${goalId}/contributions`);
      setHistory((h) => ({ ...h, [goalId]: d.contributions }));
    } catch (e) { setError(e.message); }
  }

  async function toggleHistory(g) {
    if (history[g.id]) { const n = { ...history }; delete n[g.id]; setHistory(n); }
    else refreshHistory(g.id);
  }

  async function editContribution(g, c) {
    const amount = prompt('Edit contribution amount:', c.amount);
    if (amount === null) return;
    const note = prompt('Edit note:', c.note || '') ?? c.note;
    try {
      await api(`/api/goals/${g.id}/contributions/${c.id}`, { method: 'PUT', body: { amount: Number(amount), contributionDate: String(c.contribution_date).slice(0, 10), note } });
      load(); refreshHistory(g.id);
    } catch (err) { setError(err.message); }
  }

  async function deleteContribution(g, c) {
    if (!confirm('Delete this contribution?')) return;
    try {
      await api(`/api/goals/${g.id}/contributions/${c.id}`, { method: 'DELETE' });
      setError(''); load(); refreshHistory(g.id);
    } catch (e) { setError(e.message); }
  }

  async function remove(g) {
    if (!confirm(`Delete goal “${g.name}” and all its contributions?`)) return;
    try { await api(`/api/goals/${g.id}`, { method: 'DELETE' }); setError(''); load(); }
    catch (e) { setError(e.message); }
  }

  function edit(g) {
    setEditId(g.id);
    setForm({ name: g.name, category: g.category, targetAmount: g.target_amount, initialSaved: '', targetDate: g.target_date ? String(g.target_date).slice(0, 10) : '', description: g.description || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div>
      <div className="topbar"><h1>🎯 Savings Goals</h1></div>
      {error && <div className="error">{error}</div>}
      {msg && <div className="success">{msg}</div>}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{editId ? 'Edit Goal' : 'Create a Savings Goal'}</h3>
        <form onSubmit={submit}>
          <div className="form-grid">
            <div><label>Goal name</label><input required value={form.name} onChange={set('name')} placeholder="e.g. New Laptop" /></div>
            <div><label>Category</label>
              <select value={form.category} onChange={set('category')}>{GOAL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label>Target amount</label><input required type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={set('targetAmount')} /></div>
            {!editId && <div><label>Initial saved (optional)</label><input type="number" min="0" step="0.01" value={form.initialSaved} onChange={set('initialSaved')} /></div>}
            <div><label>Target date</label><input type="date" value={form.targetDate} onChange={set('targetDate')} /></div>
            <div><label>Description</label><input value={form.description} onChange={set('description')} /></div>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn">{editId ? 'Save Changes' : 'Create Goal'}</button>
            {editId && <button type="button" className="btn secondary" onClick={() => { setEditId(null); setForm(blank); }}>Cancel</button>}
          </div>
        </form>
      </div>

      {loading && <p style={{ color: '#64748B' }}>Loading goals…</p>}
      {!loading && goals.length === 0 && <div className="card empty" style={{ marginTop: 16 }}>No goals yet — create your first savings goal above.</div>}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(min(320px,100%),1fr))', marginTop: 16 }}>
        {goals.map((g) => (
          <div className="card" key={g.id}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b>{g.name}</b>
              <span className={`badge ${g.completed ? 'green' : ''}`}>{g.completed ? '🎉 Completed' : g.category}</span>
            </div>
            <div style={{ fontSize: 14, marginTop: 8, lineHeight: 1.8 }}>
              Saved: <b>{M(g.saved)}</b> of {M(g.target_amount)}<br />
              Remaining: <b>{M(g.remaining)}</b>{g.target_date ? <> · Target: {fmtDate(g.target_date)}</> : null}
            </div>
            <div className="progress" style={{ margin: '8px 0' }}><div style={{ width: `${g.percent}%` }} /></div>
            <div style={{ fontSize: 13, color: '#64748B' }}>{g.percent}% complete</div>
            {!g.completed && (
              <div className="row" style={{ marginTop: 10 }}>
                <input style={{ width: 120 }} type="number" min="0.01" step="0.01" placeholder="Amount"
                  value={contrib[g.id]?.amount || ''} onChange={(e) => setContrib({ ...contrib, [g.id]: { ...contrib[g.id], amount: e.target.value } })} />
                <input style={{ flex: 1, minWidth: 110 }} placeholder="Note (optional)"
                  value={contrib[g.id]?.note || ''} onChange={(e) => setContrib({ ...contrib, [g.id]: { ...contrib[g.id], note: e.target.value } })} />
                <button className="btn small" onClick={() => addContribution(g)}>+ Add</button>
              </div>
            )}
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn secondary small" onClick={() => toggleHistory(g)}>Contribution History</button>
              <button className="btn secondary small" onClick={() => edit(g)}>Edit</button>
              <button className="btn danger small" onClick={() => remove(g)}>Delete</button>
            </div>
            {history[g.id] && (
              <div style={{ marginTop: 10, fontSize: 13.5 }}>
                {history[g.id].length === 0 ? 'No contributions yet.' : history[g.id].map((c) => (
                  <div key={c.id} className="row" style={{ justifyContent: 'space-between', padding: '4px 0', borderTop: '1px solid #F1F5F9' }}>
                    <span>{fmtDate(c.contribution_date)} — <b>{M(c.amount)}</b>{c.note ? ` · ${c.note}` : ''}</span>
                    <span>
                      <button className="btn secondary small" onClick={() => editContribution(g, c)}>Edit</button>{' '}
                      <button className="btn danger small" onClick={() => deleteContribution(g, c)}>✕</button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
