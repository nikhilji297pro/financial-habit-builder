import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { periodKey, computeHabitStats } from '@/lib/streaks';

// Toggle completion for the CURRENT period only. The UNIQUE(habit_id,
// period_key) constraint makes duplicate completions for a period impossible,
// and toggling again removes the record (undo).
export async function POST(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const h = await query('SELECT * FROM habits WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!h.rows.length) return err('Habit not found', 404);
  const habit = h.rows[0];
  const key = periodKey(new Date(), habit.frequency);

  const existing = await query('SELECT id FROM habit_completions WHERE habit_id=$1 AND period_key=$2', [habit.id, key]);
  let completed;
  if (existing.rows.length) {
    await query('DELETE FROM habit_completions WHERE id=$1', [existing.rows[0].id]);
    completed = false;
  } else {
    await query('INSERT INTO habit_completions (user_id, habit_id, period_key) VALUES ($1,$2,$3)', [user.id, habit.id, key]);
    completed = true;
  }
  const c = await query('SELECT period_key FROM habit_completions WHERE habit_id=$1', [habit.id]);
  return ok({ completed, ...computeHabitStats(habit, c.rows.map((r) => r.period_key)) });
}
