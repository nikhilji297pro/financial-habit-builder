import { query, initDb } from '@/lib/db';
import { requireUser, ok } from '@/lib/auth';
import { wealthSummary, growthVs } from '@/lib/wealth';

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const summary = await wealthSummary(user.id);

  const snaps = await query('SELECT * FROM wealth_snapshots WHERE user_id=$1 ORDER BY snapshot_date ASC, id ASC', [user.id]);
  const history = snaps.rows.map((s) => ({
    date: s.snapshot_date, totalAssets: Number(s.total_assets),
    totalLiabilities: Number(s.total_liabilities), netWorth: Number(s.net_worth),
  }));
  const previous = history.length ? history[history.length - 1].netWorth : null;

  const dist = await query(
    'SELECT category, COALESCE(SUM(current_value),0) AS value FROM assets WHERE user_id=$1 GROUP BY category ORDER BY value DESC', [user.id]);
  const trend = await query(
    `SELECT TO_CHAR(DATE_TRUNC('month', txn_date), 'YYYY-MM') AS month,
            COALESCE(SUM(amount) FILTER (WHERE type='income'),0) AS income,
            COALESCE(SUM(amount) FILTER (WHERE type='expense'),0) AS expenses
     FROM transactions WHERE user_id=$1 AND txn_date >= CURRENT_DATE - INTERVAL '11 months'
     GROUP BY 1 ORDER BY 1`, [user.id]);

  return ok({
    summary: { ...summary, previousNetWorth: previous, growth: growthVs(summary.netWorth, previous) },
    snapshots: history,
    assetDistribution: dist.rows.map((r) => ({ category: r.category, value: Number(r.value) })),
    monthlyTrend: trend.rows.map((r) => ({ month: r.month, income: Number(r.income), expenses: Number(r.expenses), savings: Number(r.income) - Number(r.expenses) })),
  });
}
