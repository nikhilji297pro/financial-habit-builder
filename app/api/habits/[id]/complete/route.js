import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { periodKey, computeHabitStats } from '@/lib/streaks';
import { todayISO } from '@/lib/validate';

// Toggle completion for the CURRENT period only, atomically. The single
// statement + UNIQUE(habit_id, period_key) guarantee exactly one record per
// period even when two requests arrive at the same time. Toggling again is
// the "undo" action.
export async function POST(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const id = Number(params.id);
  if (!Number.isInteger(id)) return err('Invalid habit id');
  const h = await query('SELECT * FROM habits WHERE id=$1 AND user_id=$2', [id, user.id]);
  if (!h.rows.length) return err('Habit not found', 404);
  const habit = h.rows[0];
  const key = periodKey(new Date(), habit.frequency);

  const { rows } = await query(
    `WITH existing AS (
       SELECT id FROM habit_completions WHERE habit_id=$1 AND period_key=$2
     ),
     deleted AS (
       DELETE FROM habit_completions WHERE id IN (SELECT id FROM existing) RETURNING id
     ),
     inserted AS (
       INSERT INTO habit_completions (user_id, habit_id, period_key, completion_date)
       SELECT $3, $1, $2, $4 WHERE NOT EXISTS (SELECT 1 FROM existing)
       ON CONFLICT (habit_id, period_key) DO NOTHING
       RETURNING id
     )
     SELECT (SELECT COUNT(*) FROM deleted)::int AS removed, (SELECT COUNT(*) FROM inserted)::int AS added`,
    [habit.id, key, user.id, todayISO()]);

  const toggledOn = Number(rows[0].added) > 0;
  const c = await query('SELECT period_key FROM habit_completions WHERE habit_id=$1', [habit.id]);
  return ok({ completed: toggledOn, ...computeHabitStats(habit, c.rows.map((r) => r.period_key)) });
}
