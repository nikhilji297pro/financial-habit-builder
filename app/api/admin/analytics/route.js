import { query, initDb } from '@/lib/db';
import { requireAdmin, ok } from '@/lib/auth';
import { computeHabitStats } from '@/lib/streaks';
import { goalWithProgress } from '@/lib/goals';

// Platform analytics from real records: registration trend, overall habit
// completion rate (completed periods / elapsed periods across all habits)
// and average savings-goal completion.
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  await initDb();

  const reg = await query(
    `SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month, COUNT(*) AS users
     FROM users GROUP BY 1 ORDER BY 1 DESC LIMIT 6`);
  const registrations = reg.rows.reverse().map((r) => ({ month: r.month, users: Number(r.users) }));

  const habits = await query('SELECT * FROM habits');
  let donePeriods = 0, totalPeriods = 0;
  for (const h of habits.rows) {
    const c = await query('SELECT period_key FROM habit_completions WHERE habit_id=$1', [h.id]);
    const s = computeHabitStats(h, c.rows.map((r) => r.period_key));
    donePeriods += s.completedPeriods; totalPeriods += s.totalPeriods;
  }
  const habitCompletionRate = totalPeriods ? Math.round((donePeriods / totalPeriods) * 100) : 0;

  const goalRows = await query('SELECT * FROM goals');
  let pctSum = 0, completedGoals = 0;
  for (const g of goalRows.rows) {
    const p = await goalWithProgress(g);
    pctSum += p.percent; if (p.completed) completedGoals++;
  }
  return ok({
    registrations,
    habitCompletionRate,
    avgGoalCompletion: goalRows.rows.length ? Math.round(pctSum / goalRows.rows.length) : 0,
    completedGoals,
    totalGoals: goalRows.rows.length,
  });
}
