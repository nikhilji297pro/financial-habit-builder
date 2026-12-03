import { query } from './db';

// Goal progress is always derived from the contributions table:
//   saved     = SUM(goal_contributions.amount)
//   percent   = saved / target * 100
//   remaining = target - saved
// Goal savings live ONLY here (they are not assets), so net worth never
// double-counts them.
export async function goalWithProgress(goal) {
  const { rows } = await query('SELECT COALESCE(SUM(amount),0) AS saved FROM goal_contributions WHERE goal_id=$1', [goal.id]);
  const saved = Number(rows[0].saved), target = Number(goal.target_amount);
  return {
    ...goal, target_amount: target, saved,
    remaining: Math.max(target - saved, 0),
    overSaved: Math.max(saved - target, 0),
    // Floor avoids showing 100% while the goal is still a few paise short.
    percent: target ? Math.min(100, Math.floor((saved / target) * 100)) : 0,
    completed: saved >= target,
  };
}
