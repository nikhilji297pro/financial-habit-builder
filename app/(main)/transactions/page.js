'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useUser } from '@/components/UserContext';
import { fmtMoney, fmtDate } from '@/lib/format';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '@/lib/constants';

const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const blank = { type: 'expense', title: '', amount: '', category: 'Food', txnDate: localDate(), paymentMethod: '', description: '' };
const now = new Date();

export default function TransactionsPage() {
  const user = useUser();
  const cur = user.currency;
  const M = (n) => fmtMoney(n, cur);
  const [txns, setTxns] = useState([]);
  const [summary, setSummary] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [filters, setFilters] = useState({ search: '', type: '', category: '', sort: 'date_desc' });
  const [budgetForm, setBudgetForm] = useState({ category: 'Food', monthlyLimit: '' });
  const [bMonth, setBMonth] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  // The budget year is edited as raw text so intermediate states (empty field,
  // partial year) never fight the typist; only complete, plausible years are
  // committed to bMonth (which is what the API fetch uses).
  const [yearText, setYearText] = useState(String(now.getFullYear()));
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Debounce the title search: typing must not fire a fetch and a full list
  // re-render on every keystroke — that churn is what makes mobile browsers
  // drop the soft keyboard / steal focus. The fetch runs only after a pause.
  const [debSearch, setDebSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebSearch(filters.search), 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  const load = useCallback(() => {
    const params = { type: filters.type, category: filters.category, sort: filters.sort, search: debSearch };
    const q = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));
    setError('');
    api(`/api/transactions?${q}`).then((d) => { setTxns(d.transactions); setSummary(d.summary); setLoading(false); }).catch((e) => { setError(e.message); setLoading(false); });
    api(`/api/budgets?month=${bMonth.month}&year=${bMonth.year}`).then((d) => setBudgets(d.budgets)).catch(() => {});
  }, [filters.type, filters.category, filters.sort, debSearch, bMonth]);
  useEffect(load, [load]);

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setF = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setError(''); setMsg('');
    try {
      if (editId) await api(`/api/transactions/${editId}`, { method: 'PUT', body: form });
      else await api('/api/transactions', { method: 'POST', body: form });
      setForm(blank); setEditId(null); setMsg(editId ? 'Transaction updated.' : 'Transaction added.');
      load();
    } catch (err) { setError(err.message); }
  }

  async function remove(id) {
    if (!confirm('Delete this transaction? Totals will update immediately.')) return;
    try { await api(`/api/transactions/${id}`, { method: 'DELETE' }); setError(''); setMsg('Transaction deleted.'); load(); }
    catch (e) { setError(e.message); }
  }

  function edit(t) {
    setEditId(t.id);
    setForm({ type: t.type, title: t.title, amount: t.amount, category: t.category, txnDate: String(t.txn_date).slice(0, 10), paymentMethod: t.payment_method || '', description: t.description || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveBudget(e) {
    e.preventDefault(); setError('');
    try {
      await api('/api/budgets', { method: 'POST', body: { ...budgetForm, month: bMonth.month, year: bMonth.year } });
      setBudgetForm({ category: 'Food', monthlyLimit: '' }); setMsg('Budget saved.'); load();
    } catch (err) { setError(err.message); }
  }

  return (
    <div>
      <div className="topbar"><h1>💸 Income & Expenses</h1></div>
      {error && <div className="error">{error}</div>}
      {msg && <div className="success">{msg}</div>}

      {summary && (
        <div className="grid cards" style={{ marginBottom: 18 }}>
          <div className="card"><div className="k">Income (filtered)</div><div className="v pos">{M(summary.totalIncome)}</div></div>
          <div className="card"><div className="k">Expenses (filtered)</div><div className="v neg">{M(summary.totalExpenses)}</div></div>
          <div className="card"><div className="k">Net Cash Flow</div><div className={`v ${summary.netCashFlow >= 0 ? 'pos' : 'neg'}`}>{M(summary.netCashFlow)}</div></div>
          <div className="card"><div className="k">Avg Daily Spend</div><div className="v">{M(Math.round(summary.avgDailySpend))}</div></div>
          <div className="card"><div className="k">Top Expense Category</div><div className="v" style={{ fontSize: 18 }}>{summary.topExpenseCategory || '—'}</div></div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>{editId ? 'Edit Transaction' : 'Add Transaction'}</h3>
        <form onSubmit={submit}>
          <div className="form-grid">
            <div><label>Type</label>
              <select value={form.type} onChange={(e) => { const t = e.target.value; setForm({ ...form, type: t, category: t === 'income' ? 'Salary' : 'Food' }); }}>
                <option value="income">Income</option><option value="expense">Expense</option>
              </select></div>
            <div><label>Title</label><input required value={form.title} onChange={set('title')} placeholder="e.g. Salary, Groceries" /></div>
            <div><label>Amount</label><input required type="number" min="0.01" step="0.01" value={form.amount} onChange={set('amount')} /></div>
            <div><label>Category</label>
              <select value={form.category} onChange={set('category')}>{categories.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label>Date</label><input required type="date" value={form.txnDate} onChange={set('txnDate')} /></div>
            <div><label>Payment method (optional)</label><input value={form.paymentMethod} onChange={set('paymentMethod')} placeholder="UPI, Cash, Card…" /></div>
            <div><label>Description (optional)</label><input value={form.description} onChange={set('description')} /></div>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn">{editId ? 'Save Changes' : 'Add Transaction'}</button>
            {editId && <button type="button" className="btn secondary" onClick={() => { setEditId(null); setForm(blank); }}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="row" style={{ marginTop: 20 }}>
        <input style={{ maxWidth: 220 }} placeholder="🔍 Search by title…" value={filters.search} onChange={setF('search')} />
        <select style={{ width: 150 }} value={filters.type} onChange={setF('type')}>
          <option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option>
        </select>
        <select style={{ width: 170 }} value={filters.category} onChange={setF('category')}>
          <option value="">All categories</option>
          {[...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].filter((v, i, a) => a.indexOf(v) === i).map((c) => <option key={c}>{c}</option>)}
        </select>
        <select style={{ width: 170 }} value={filters.sort} onChange={setF('sort')}>
          <option value="date_desc">Newest first</option><option value="date_asc">Oldest first</option>
          <option value="amount_desc">Amount: high → low</option><option value="amount_asc">Amount: low → high</option>
        </select>
      </div>

      <div className="card" style={{ marginTop: 14, overflowX: 'auto' }}>
        {loading && <p style={{ color: '#64748B' }}>Loading transactions…</p>}
        {!loading && txns.length === 0 && <div className="empty">No transactions match. Add your first one above.</div>}
        {txns.length > 0 && (
          <table>
            <thead><tr><th>Title</th><th>Type</th><th>Category</th><th>Date</th><th style={{ textAlign: 'right' }}>Amount</th><th></th></tr></thead>
            <tbody>
              {txns.map((t) => (
                <tr key={t.id}>
                  <td>{t.title}{t.description ? <div style={{ fontSize: 12, color: '#64748B' }}>{t.description}</div> : null}</td>
                  <td><span className={`badge ${t.type === 'income' ? 'green' : 'red'}`}>{t.type}</span></td>
                  <td>{t.category}</td><td>{fmtDate(t.txn_date)}</td>
                  <td style={{ textAlign: 'right' }} className={t.type === 'income' ? 'pos' : 'neg'}>{t.type === 'income' ? '+' : '−'}{M(t.amount)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn secondary small" onClick={() => edit(t)}>Edit</button>{' '}
                    <button className="btn danger small" onClick={() => remove(t.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2 className="section-title">Monthly Budgets</h2>
      <div className="card">
        <form onSubmit={saveBudget} className="row" style={{ marginBottom: 16 }}>
          <select style={{ width: 170 }} value={budgetForm.category} onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input style={{ width: 170 }} type="number" min="0" step="0.01" required placeholder="Monthly limit"
            value={budgetForm.monthlyLimit} onChange={(e) => setBudgetForm({ ...budgetForm, monthlyLimit: e.target.value })} />
          <select style={{ width: 120 }} value={bMonth.month} onChange={(e) => setBMonth({ ...bMonth, month: Number(e.target.value) })}>
            {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input style={{ width: 100 }} type="number" inputMode="numeric" value={yearText} onChange={(e) => {
            setYearText(e.target.value);
            const y = parseInt(e.target.value, 10);
            if (y >= 1970 && y <= 2100) setBMonth({ ...bMonth, year: y });
          }} onBlur={() => { const y = parseInt(yearText, 10); if (!(y >= 1970 && y <= 2100)) setYearText(String(bMonth.year)); else setBMonth({ ...bMonth, year: y }); }} />
          <button className="btn">Set Budget</button>
        </form>
        {budgets.length === 0 && <div className="empty">No budgets for this month yet.</div>}
        {budgets.map((b) => (
          <div key={b.id} style={{ marginBottom: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b>{b.category}</b>
              <span style={{ fontSize: 13.5 }}>
                {M(b.spent)} / {M(b.monthly_limit)} · <b className={b.percent >= 100 ? 'neg' : b.percent >= 80 ? 'warn' : 'pos'}>{b.percent}%</b>
                {b.percent >= 100 ? ' ⚠️ Over budget!' : b.percent >= 80 ? ' ⚠️ Nearing limit' : ''}
              </span>
              <button className="btn danger small" onClick={async () => {
                if (!confirm('Remove this budget?')) return;
                try { await api(`/api/budgets/${b.id}`, { method: 'DELETE' }); setError(''); load(); }
                catch (e) { setError(e.message); }
              }}>Remove</button>
            </div>
            <div className="progress" style={{ marginTop: 5 }}>
              <div style={{ width: `${Math.min(b.percent, 100)}%`, background: b.percent >= 100 ? '#DC2626' : b.percent >= 80 ? '#F59E0B' : '#16A34A' }} />
            </div>
            <div style={{ fontSize: 12.5, color: '#64748B' }}>{M(Math.max(b.remaining, 0))} remaining</div>
          </div>
        ))}
      </div>
    </div>
  );
}
