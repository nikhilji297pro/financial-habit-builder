'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useUser } from '@/components/UserContext';
import { fmtMoney, fmtDate } from '@/lib/format';
import { IncomeExpenseChart, CategoryPie } from '@/components/Charts';

export default function DashboardPage() {
  const user = useUser();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api(`/api/dashboard?month=${month}&year=${year}`).then((d) => { setData(d); setError(''); }).catch((e) => setError(e.message));
  }, [month, year]);
  useEffect(load, [load]);

  if (!data) return error
    ? <div className="error">{error} <button className="btn small" onClick={load}>Retry</button></div>
    : <p style={{ color: '#64748B' }}>Loading dashboard…</p>;
  const s = data.summary, cur = user.currency;
  const M = (n) => fmtMoney(n, cur);

  const cards = [
    ['Total Income', s.totalIncome, 'pos'], ['Total Expenses', s.totalExpenses, 'neg'],
    ['Net Savings', s.netSavings, s.netSavings >= 0 ? 'pos' : 'neg'], ['Savings Rate', `${s.savingsRate}%`, ''],
    ['Current Assets', s.totalAssets, ''], ['Total Liabilities', s.totalLiabilities, 'neg'],
    ['Investment Value', s.investmentValue, ''], ['Net Worth', s.netWorth, s.netWorth >= 0 ? 'pos' : 'neg'],
  ];

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Welcome back, {(user.fullName || 'there').split(' ')[0]} 👋</h1>
          <div style={{ color: '#64748B', fontSize: 14 }}>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
        <div className="row">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} style={{ width: 130 }}>
            {['January','February','March','April','May','June','July','August','September','October','November','December'].map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={{ width: 100 }}>
            {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {error && <div className="error" style={{ marginBottom: 10 }}>{error} <button className="btn small" onClick={load}>Retry</button></div>}
      {data.messages.map((m, i) => <div key={i} className="msg">💡 {m}</div>)}

      <div className="grid cards">
        {cards.map(([k, v, cls]) => (
          <div className="card" key={k}><div className="k">{k}</div><div className={`v ${cls}`}>{typeof v === 'number' ? M(v) : v}</div></div>
        ))}
      </div>
      {s.previousNetWorth !== null && (
        <p style={{ fontSize: 14, color: '#64748B', marginTop: 10 }}>
          Net worth vs last snapshot ({M(s.previousNetWorth)}):{' '}
          <b className={s.growth.change >= 0 ? 'pos' : 'neg'}>
            {s.growth.change >= 0 ? '+' : ''}{M(s.growth.change)}{s.growth.percent !== null ? ` (${s.growth.percent}%)` : ''}
          </b>
        </p>
      )}

      <div className="row" style={{ marginTop: 14 }}>
        <Link href="/transactions" className="btn">+ Add Income / Expense</Link>
        <Link href="/habits" className="btn secondary">Create Habit</Link>
        <Link href="/goals" className="btn secondary">Create Savings Goal</Link>
        <Link href="/wealth" className="btn secondary">Add Asset</Link>
        <Link href="/wealth" className="btn secondary">View Reports</Link>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))', marginTop: 8 }}>
        <div>
          <h2 className="section-title">Income vs Expenses (last 12 months)</h2>
          <div className="card"><IncomeExpenseChart data={data.monthlyTrend} format={M} /></div>
        </div>
        <div>
          <h2 className="section-title">Expense Breakdown — selected month</h2>
          <div className="card"><CategoryPie data={data.expenseBreakdown} format={M} /></div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))' }}>
        <div>
          <h2 className="section-title">Savings Goals</h2>
          <div className="card">
            {data.goals.length === 0 && <div className="empty">No goals yet. <Link href="/goals">Create one →</Link></div>}
            {data.goals.map((g) => (
              <div key={g.id} style={{ marginBottom: 14 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <b>{g.name}</b><span className="badge green">{g.percent}%</span>
                </div>
                <div className="progress" style={{ margin: '6px 0' }}><div style={{ width: `${g.percent}%` }} /></div>
                <div style={{ fontSize: 13, color: '#64748B' }}>{M(g.saved)} of {M(g.target_amount)} · {M(g.remaining)} left{g.target_date ? ` · by ${fmtDate(g.target_date)}` : ''}</div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="section-title">Financial Habits</h2>
          <div className="card">
            {data.habits.active === 0 && <div className="empty">No active habits. <Link href="/habits">Start one →</Link></div>}
            {data.habits.active > 0 && (
              <>
                <p style={{ margin: '0 0 10px', fontSize: 14 }}>
                  Active: <b>{data.habits.active}</b> · Done this period: <b>{data.habits.doneThisPeriod}</b> · Pending: <b>{data.habits.pending}</b><br />
                  Best current streak: <b>🔥 {data.habits.bestCurrentStreak}</b> · Avg completion: <b>{data.habits.avgCompletionRate}%</b>
                </p>
                {data.habits.list.slice(0, 5).map((h) => (
                  <div key={h.id} className="row" style={{ justifyContent: 'space-between', padding: '5px 0', borderTop: '1px solid #F1F5F9' }}>
                    <span style={{ fontSize: 14 }}>{h.name} <span style={{ color: '#64748B' }}>({h.frequency})</span></span>
                    <span className={`badge ${h.doneThisPeriod ? 'green' : 'amber'}`}>{h.doneThisPeriod ? 'Done' : 'Pending'} · 🔥{h.currentStreak}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      <h2 className="section-title">Recent Transactions</h2>
      <div className="card" style={{ overflowX: 'auto' }}>
        {data.recentTransactions.length === 0 && <div className="empty">No transactions yet.</div>}
        {data.recentTransactions.length > 0 && (
          <table>
            <thead><tr><th>Title</th><th>Category</th><th>Date</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
            <tbody>
              {data.recentTransactions.map((t) => (
                <tr key={t.id}>
                  <td>{t.title}</td><td>{t.category}</td><td>{fmtDate(t.txn_date)}</td>
                  <td style={{ textAlign: 'right' }} className={t.type === 'income' ? 'pos' : 'neg'}>
                    {t.type === 'income' ? '+' : '−'}{M(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
