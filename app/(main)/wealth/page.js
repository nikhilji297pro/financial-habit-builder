'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useUser } from '@/components/UserContext';
import { fmtMoney, fmtDate } from '@/lib/format';
import { ASSET_CATEGORIES, LIABILITY_CATEGORIES } from '@/lib/constants';
import { NetWorthChart, CategoryPie, IncomeExpenseChart } from '@/components/Charts';

const blankAsset = { name: '', category: 'Bank Savings', currentValue: '', acquisitionDate: '', description: '' };
const blankLiab = { name: '', category: 'Personal Loan', outstandingAmount: '' };

export default function WealthPage() {
  const user = useUser();
  const M = (n) => fmtMoney(n, user.currency);
  const [wealth, setWealth] = useState(null);
  const [assets, setAssets] = useState([]);
  const [liabs, setLiabs] = useState([]);
  const [aForm, setAForm] = useState(blankAsset);
  const [lForm, setLForm] = useState(blankLiab);
  const [aEdit, setAEdit] = useState(null);
  const [lEdit, setLEdit] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setError('');
    Promise.all([
      api('/api/wealth').then(setWealth),
      api('/api/assets').then((d) => setAssets(d.assets)),
      api('/api/liabilities').then((d) => setLiabs(d.liabilities)),
    ]).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  async function submitAsset(e) {
    e.preventDefault(); setError('');
    try {
      if (aEdit) await api(`/api/assets/${aEdit}`, { method: 'PUT', body: aForm });
      else await api('/api/assets', { method: 'POST', body: aForm });
      setAForm(blankAsset); setAEdit(null); setMsg('Asset saved.'); load();
    } catch (err) { setError(err.message); }
  }
  async function submitLiab(e) {
    e.preventDefault(); setError('');
    try {
      if (lEdit) await api(`/api/liabilities/${lEdit}`, { method: 'PUT', body: lForm });
      else await api('/api/liabilities', { method: 'POST', body: lForm });
      setLForm(blankLiab); setLEdit(null); setMsg('Liability saved.'); load();
    } catch (err) { setError(err.message); }
  }
  async function snapshot() {
    try {
      await api('/api/wealth/snapshot', { method: 'POST' });
      setError(''); setMsg('📸 Wealth snapshot saved for today.'); load();
    } catch (e) { setError(e.message); }
  }

  const s = wealth?.summary;
  return (
    <div>
      <div className="topbar">
        <h1>📈 Wealth Growth & Analytics</h1>
        <button className="btn" onClick={snapshot}>📸 Take Net-Worth Snapshot</button>
      </div>
      {error && <div className="error">{error}</div>}
      {msg && <div className="success">{msg}</div>}

      {s && (
        <div className="grid cards">
          <div className="card"><div className="k">Total Assets</div><div className="v pos">{M(s.totalAssets)}</div></div>
          <div className="card"><div className="k">Total Liabilities</div><div className="v neg">{M(s.totalLiabilities)}</div></div>
          <div className="card"><div className="k">Investment Value</div><div className="v">{M(s.investmentValue)}</div></div>
          <div className="card"><div className="k">Current Net Worth</div><div className={`v ${s.netWorth >= 0 ? 'pos' : 'neg'}`}>{M(s.netWorth)}</div>
            <div className="s">Net Worth = Assets − Liabilities</div></div>
          <div className="card"><div className="k">Vs Last Snapshot</div>
            <div className={`v ${s.growth.change === null ? '' : s.growth.change >= 0 ? 'pos' : 'neg'}`} style={{ fontSize: 19 }}>
              {s.growth.change === null ? 'No snapshot yet' : `${s.growth.change >= 0 ? '+' : ''}${M(s.growth.change)}${s.growth.percent !== null ? ` (${s.growth.percent}%)` : ''}`}
            </div>
            <div className="s">{s.previousNetWorth !== null ? `Previous: ${M(s.previousNetWorth)}` : 'Take a snapshot to track growth'}</div></div>
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))', marginTop: 8 }}>
        <div>
          <h2 className="section-title">Net Worth Growth (snapshots)</h2>
          <div className="card"><NetWorthChart data={wealth?.snapshots?.map((x) => ({ ...x, date: fmtDate(x.date) }))} format={M} /></div>
        </div>
        <div>
          <h2 className="section-title">Asset Distribution</h2>
          <div className="card"><CategoryPie data={wealth?.assetDistribution} format={M} /></div>
        </div>
      </div>
      <h2 className="section-title">Monthly Income vs Expenses & Savings</h2>
      <div className="card"><IncomeExpenseChart data={wealth?.monthlyTrend} format={M} /></div>
      {wealth?.monthlyTrend?.length > 0 && (
        <p style={{ fontSize: 13.5, color: '#64748B' }}>
          Savings by month: {wealth.monthlyTrend.map((t) => `${t.month}: ${M(t.savings)}`).join(' · ')}
        </p>
      )}

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(340px,100%),1fr))' }}>
        <div>
          <h2 className="section-title">Assets</h2>
          <div className="card">
            <form onSubmit={submitAsset}>
              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div><label>Name</label><input required value={aForm.name} onChange={(e) => setAForm({ ...aForm, name: e.target.value })} placeholder="e.g. Savings Account" /></div>
                <div><label>Category</label>
                  <select value={aForm.category} onChange={(e) => setAForm({ ...aForm, category: e.target.value })}>{ASSET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label>Current value</label><input required type="number" min="0" step="0.01" value={aForm.currentValue} onChange={(e) => setAForm({ ...aForm, currentValue: e.target.value })} /></div>
                <div><label>Acquisition date (optional)</label><input type="date" value={aForm.acquisitionDate} onChange={(e) => setAForm({ ...aForm, acquisitionDate: e.target.value })} /></div>
              </div>
              <div style={{ marginTop: 10 }}><label>Description (optional)</label>
                <input value={aForm.description} onChange={(e) => setAForm({ ...aForm, description: e.target.value })} /></div>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn">{aEdit ? 'Save Asset' : 'Add Asset'}</button>
                {aEdit && <button type="button" className="btn secondary" onClick={() => { setAEdit(null); setAForm(blankAsset); }}>Cancel</button>}
              </div>
            </form>
            <div style={{ marginTop: 14 }}>
              {loading && <p style={{ color: '#64748B' }}>Loading assets…</p>}
              {!loading && assets.length === 0 && <div className="empty">No assets recorded yet.</div>}
              {assets.map((a) => (
                <div key={a.id} className="row" style={{ justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid #F1F5F9', fontSize: 14 }}>
                  <span>{a.name} <span style={{ color: '#64748B' }}>({a.category})</span></span>
                  <span><b>{M(a.current_value)}</b>{' '}
                    <button className="btn secondary small" onClick={() => { setAEdit(a.id); setAForm({ name: a.name, category: a.category, currentValue: a.current_value, acquisitionDate: a.acquisition_date ? String(a.acquisition_date).slice(0, 10) : '', description: a.description || '' }); }}>Edit</button>{' '}
                    <button className="btn danger small" onClick={async () => {
                      if (!confirm('Delete this asset?')) return;
                      try { await api(`/api/assets/${a.id}`, { method: 'DELETE' }); setError(''); load(); }
                      catch (e) { setError(e.message); }
                    }}>✕</button>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h2 className="section-title">Liabilities</h2>
          <div className="card">
            <form onSubmit={submitLiab}>
              <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <div><label>Name</label><input required value={lForm.name} onChange={(e) => setLForm({ ...lForm, name: e.target.value })} placeholder="e.g. Education Loan" /></div>
                <div><label>Category</label>
                  <select value={lForm.category} onChange={(e) => setLForm({ ...lForm, category: e.target.value })}>{LIABILITY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label>Outstanding amount</label><input required type="number" min="0" step="0.01" value={lForm.outstandingAmount} onChange={(e) => setLForm({ ...lForm, outstandingAmount: e.target.value })} /></div>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn">{lEdit ? 'Save Liability' : 'Add Liability'}</button>
                {lEdit && <button type="button" className="btn secondary" onClick={() => { setLEdit(null); setLForm(blankLiab); }}>Cancel</button>}
              </div>
            </form>
            <div style={{ marginTop: 14 }}>
              {loading && <p style={{ color: '#64748B' }}>Loading liabilities…</p>}
              {!loading && liabs.length === 0 && <div className="empty">No liabilities recorded — great! 🎉</div>}
              {liabs.map((l) => (
                <div key={l.id} className="row" style={{ justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid #F1F5F9', fontSize: 14 }}>
                  <span>{l.name} <span style={{ color: '#64748B' }}>({l.category})</span></span>
                  <span><b className="neg">{M(l.outstanding_amount)}</b>{' '}
                    <button className="btn secondary small" onClick={() => { setLEdit(l.id); setLForm({ name: l.name, category: l.category, outstandingAmount: l.outstanding_amount }); }}>Edit</button>{' '}
                    <button className="btn danger small" onClick={async () => {
                      if (!confirm('Delete this liability?')) return;
                      try { await api(`/api/liabilities/${l.id}`, { method: 'DELETE' }); setError(''); load(); }
                      catch (e) { setError(e.message); }
                    }}>✕</button>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p style={{ fontSize: 13, color: '#64748B' }}>Asset values are manually entered estimates (Phase 1). Goal savings are tracked separately on the Savings Goals page and are not double-counted in net worth.</p>
    </div>
  );
}
