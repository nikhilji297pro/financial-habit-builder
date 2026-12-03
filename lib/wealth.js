import { query } from './db';
import { INVESTMENT_CATEGORIES } from './constants';

// Net Worth = Total Assets − Total Liabilities, always computed live from the
// assets/liabilities tables (never stored on the user), so it can never drift
// out of sync. Snapshots are the only stored history.
export async function wealthSummary(userId) {
  const a = await query('SELECT COALESCE(SUM(current_value),0) AS total FROM assets WHERE user_id=$1', [userId]);
  const l = await query('SELECT COALESCE(SUM(outstanding_amount),0) AS total FROM liabilities WHERE user_id=$1', [userId]);
  const inv = await query(
    `SELECT COALESCE(SUM(current_value),0) AS total FROM assets WHERE user_id=$1 AND category = ANY($2)`,
    [userId, INVESTMENT_CATEGORIES]);
  const totalAssets = Number(a.rows[0].total);
  const totalLiabilities = Number(l.rows[0].total);
  return { totalAssets, totalLiabilities, investmentValue: Number(inv.rows[0].total), netWorth: totalAssets - totalLiabilities };
}

// Growth vs the most recent snapshot. Percentage growth is only defined when
// the previous net worth is positive; zero/negative baselines return null so
// the UI can show the absolute change instead of a misleading percentage.
export function growthVs(current, previous) {
  if (previous === null || previous === undefined) return { change: null, percent: null };
  const change = current - previous;
  return { change, percent: previous > 0 ? Math.round((change / previous) * 1000) / 10 : null };
}
