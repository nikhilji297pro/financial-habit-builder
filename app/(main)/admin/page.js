'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { IncomeExpenseChart } from '@/components/Charts';

// Admin-only page. The APIs behind it re-check the admin role on the server,
// so this page cannot be used by ordinary users even if visited directly.
export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  // Debounce the user search: typing must not refetch the whole panel on every
  // keystroke — that re-render churn is what makes mobile browsers drop the
  // soft keyboard / steal focus. Stats/analytics/feedback load once (and after
  // actions); only the user list refetches, after a short typing pause.
  const [debSearch, setDebSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadMeta = useCallback(() => {
    api('/api/admin/dashboard').then((d) => setStats(d.stats)).catch((e) => setError(e.message));
    api('/api/admin/analytics').then(setAnalytics).catch(() => {});
    api('/api/admin/feedback').then((d) => setFeedback(d.feedback)).catch(() => {});
  }, []);
  const loadUsers = useCallback(() => {
    api(`/api/admin/users?search=${encodeURIComponent(debSearch)}`).then((d) => setUsers(d.users)).catch(() => {});
  }, [debSearch]);
  const load = useCallback(() => { loadMeta(); loadUsers(); }, [loadMeta, loadUsers]);
  useEffect(loadMeta, [loadMeta]);
  useEffect(loadUsers, [loadUsers]);

  async function toggleStatus(u) {
    const action = u.is_active ? 'disable' : 'reactivate';
    if (!confirm(`${action === 'disable' ? 'Disable' : 'Reactivate'} account for ${u.email}?`)) return;
    await api(`/api/admin/users/${u.id}/status`, { method: 'PUT', body: { isActive: !u.is_active } });
    load();
  }

  async function setFeedbackStatus(f, status) {
    await api(`/api/admin/feedback/${f.id}`, { method: 'PUT', body: { status } });
    load();
  }

  if (error) return <div className="error">{error}</div>;

  return (
    <div>
      <div className="topbar"><h1>🛡️ Admin Panel</h1></div>

      {stats && (
        <div className="grid cards">
          {[['Total Users', stats.totalUsers], ['Active Users', stats.activeUsers], ['Total Transactions', stats.totalTransactions],
            ['Total Habits', stats.totalHabits], ['Total Savings Goals', stats.totalGoals], ['Open Feedback', stats.openFeedback]
          ].map(([k, v]) => (
            <div className="card" key={k}><div className="k">{k}</div><div className="v">{v}</div></div>
          ))}
        </div>
      )}

      {analytics && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))', marginTop: 8 }}>
          <div>
            <h2 className="section-title">User Registrations (recent months)</h2>
            <div className="card">
              <IncomeExpenseChart data={analytics.registrations.map((r) => ({ month: r.month, income: r.users, expenses: 0 }))} />
              <p style={{ fontSize: 13, color: '#64748B' }}>Bars show new user registrations per month.</p>
            </div>
          </div>
          <div>
            <h2 className="section-title">Engagement Analytics</h2>
            <div className="card" style={{ fontSize: 15, lineHeight: 2.1 }}>
              🔥 Platform habit completion rate: <b>{analytics.habitCompletionRate}%</b><br />
              🎯 Average savings-goal completion: <b>{analytics.avgGoalCompletion}%</b><br />
              🏆 Goals fully completed: <b>{analytics.completedGoals}</b> of {analytics.totalGoals}
            </div>
          </div>
        </div>
      )}

      <h2 className="section-title">User Management</h2>
      <input style={{ maxWidth: 320, marginBottom: 12 }} placeholder="🔍 Search users by name or email…"
        value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="card" style={{ overflowX: 'auto' }}>
        {users.length === 0 && <div className="empty">No users found.</div>}
        {users.length > 0 && (
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name}</td><td>{u.email}</td><td>{u.role}</td><td>{fmtDate(u.created_at)}</td>
                  <td><span className={`badge ${u.is_active ? 'green' : 'red'}`}>{u.is_active ? 'active' : 'disabled'}</span></td>
                  <td><button className={`btn small ${u.is_active ? 'danger' : ''}`} onClick={() => toggleStatus(u)}>{u.is_active ? 'Disable' : 'Reactivate'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2 className="section-title">Feedback & Complaints</h2>
      {feedback.length === 0 && <div className="card empty">No feedback submitted yet.</div>}
      {feedback.map((f) => (
        <div className="card" key={f.id} style={{ marginBottom: 10 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>{f.subject}</b>
            <span className={`badge ${f.status === 'resolved' ? 'green' : f.status === 'in-progress' ? 'amber' : ''}`}>{f.status}</span>
          </div>
          <p style={{ fontSize: 14, margin: '6px 0' }}>{f.message}</p>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12.5, color: '#64748B' }}>From {f.full_name} ({f.email}) · {fmtDate(f.created_at)}</span>
            <span className="row">
              <button className="btn secondary small" onClick={() => setFeedbackStatus(f, 'in-progress')}>Mark In-Progress</button>
              <button className="btn small" onClick={() => setFeedbackStatus(f, 'resolved')}>Mark Resolved</button>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
