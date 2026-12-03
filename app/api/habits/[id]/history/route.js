import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
export async function GET(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const h = await query('SELECT id FROM habits WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!h.rows.length) return err('Habit not found', 404);
  const { rows } = await query(
    'SELECT * FROM habit_completions WHERE habit_id=$1 ORDER BY completion_date DESC LIMIT 100', [params.id]);
  return ok({ history: rows });
}
