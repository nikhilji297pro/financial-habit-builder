import { query, initDb } from '@/lib/db';
import { requireUser, ok } from '@/lib/auth';
import { wealthSummary, growthVs } from '@/lib/wealth';
import { goalWithProgress } from '@/lib/goals';
import { computeHabitStats } from '@/lib/streaks';
import { queryMonthYear, todayISO } from '@/lib/validate';

// Everything on the dashboard is aggregated live from the user's own records
// for the selected month — nothing is hardcoded.
export async function GET(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { month, year } = queryMonthYear(new URL(req.url).searchParams);
  const uid = user.id;

  const sums = await query(
    `SELECT COALESCE(SUM(amount) FILTER (WHERE type='income'),0) AS income,
            COALESCE(SUM(amount) FILTER (WHERE type='expense'),0) AS expenses
     FROM transactions WHERE user_id=$1 AND EXTRACT(MONTH FROM txn_date)=$2 AND EXTRACT(YEAR FROM txn_date)=$3`,
    [uid, month, year]);
  const totalIncome = Number(sums.rows[0].income);
  const totalExpenses = Number(sums.rows[0].expenses);
  const netSavings = totalIncome - totalExpenses;
  // Savings rate guards division by zero when there is no income.
  const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 1000) / 10 : 0;

  const wealth = await wealthSummary(uid);
  // Compare against the latest snapshot from a previous day: a snapshot taken
  // today must not be compared with itself.
  const lastSnap = await query(
    'SELECT net_worth FROM wealth_snapshots WHERE user_id=$1 AND snapshot_date < $2 ORDER BY snapshot_date DESC, id DESC LIMIT 1',
    [uid, todayISO()]);
  const prevNetWorth = lastSnap.rows.length ? Number(lastSnap.rows[0].net_worth) : null;

  const trend = await query(
    `SELECT TO_CHAR(DATE_TRUNC('month', txn_date), 'YYYY-MM') AS month,
            COALESCE(SUM(amount) FILTER (WHERE type='income'),0) AS income,
            COALESCE(SUM(amount) FILTER (WHERE type='expense'),0) AS expenses
     FROM transactions WHERE user_id=$1 AND txn_date >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '11 months'
     GROUP BY 1 ORDER BY 1`, [uid]);

  const breakdown = await query(
    `SELECT category, SUM(amount) AS value FROM transactions
     WHERE user_id=$1 AND type='expense' AND EXTRACT(MONTH FROM txn_date)=$2 AND EXTRACT(YEAR FROM txn_date)=$3
     GROUP BY category ORDER BY value DESC`, [uid, month, year]);

  const goalRows = await query('SELECT * FROM goals WHERE user_id=$1 ORDER BY created_at DESC LIMIT 5', [uid]);
  const goals = [];
  for (const g of goalRows.rows) goals.push(await goalWithProgress(g));

  const habitRows = await query('SELECT * FROM habits WHERE user_id=$1 AND is_active=TRUE', [uid]);
  let habitsDoneToday = 0, bestCurrentStreak = 0, rateSum = 0;
  const habitOverview = [];
  for (const h of habitRows.rows) {
    const c = await query('SELECT period_key FROM habit_completions WHERE habit_id=$1', [h.id]);
    const stats = computeHabitStats(h, c.rows.map((r) => r.period_key));
    if (stats.doneThisPeriod) habitsDoneToday++;
    bestCurrentStreak = Math.max(bestCurrentStreak, stats.currentStreak);
    rateSum += stats.completionRate;
    habitOverview.push({ id: h.id, name: h.name, frequency: h.frequency, ...stats });
  }

  const recent = await query(
    'SELECT * FROM transactions WHERE user_id=$1 ORDER BY txn_date DESC, id DESC LIMIT 8', [uid]);

  // Motivational messages derived from the user's actual numbers.
  const messages = [];
  if (bestCurrentStreak >= 7) messages.push(`Amazing — a ${bestCurrentStreak}-period habit streak! Keep it going.`);
  if (goals.length && goals[0].percent > 0) messages.push(`Your ${goals[0].name} is ${goals[0].percent}% complete.`);
  if (totalIncome > 0 && netSavings >= 0) messages.push(`You saved ${savingsRate}% of your income this month.`);
  if (totalIncome > 0 && netSavings < 0) messages.push('Spending exceeded income this month — check your top categories.');
  if (habitRows.rows.length > habitsDoneToday) messages.push(`You have ${habitRows.rows.length - habitsDoneToday} habit(s) still pending for this period.`);

  return ok({
    month, year,
    summary: {
      totalIncome, totalExpenses, netSavings, savingsRate,
      totalAssets: wealth.totalAssets, totalLiabilities: wealth.totalLiabilities,
      investmentValue: wealth.investmentValue, netWorth: wealth.netWorth,
      previousNetWorth: prevNetWorth, growth: growthVs(wealth.netWorth, prevNetWorth),
    },
    monthlyTrend: trend.rows.map((r) => ({ month: r.month, income: Number(r.income), expenses: Number(r.expenses) })),
    expenseBreakdown: breakdown.rows.map((r) => ({ category: r.category, value: Number(r.value) })),
    goals,
    habits: {
      active: habitRows.rows.length, doneThisPeriod: habitsDoneToday,
      pending: habitRows.rows.length - habitsDoneToday, bestCurrentStreak,
      avgCompletionRate: habitRows.rows.length ? Math.round(rateSum / habitRows.rows.length) : 0,
      list: habitOverview,
    },
    recentTransactions: recent.rows,
    messages,
  });
}
