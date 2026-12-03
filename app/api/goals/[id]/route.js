import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';
import { GOAL_CATEGORIES } from '@/lib/constants';
import { goalWithProgress } from '@/lib/goals';

export async function PUT(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { name, category, targetAmount, targetDate, description } = data;
  if (!name?.trim()) return err('Goal name is required');
  if (!GOAL_CATEGORIES.includes(category)) return err('Invalid category');
  if (!(Number(targetAmount) > 0)) return err('Target amount must be greater than zero');
  const { rows } = await query(
    'UPDATE goals SET name=$1,category=$2,target_amount=$3,target_date=$4,description=$5 WHERE id=$6 AND user_id=$7 RETURNING *',
    [name.trim(), category, targetAmount, targetDate || null, description || null, params.id, user.id]);
  if (!rows.length) return err('Goal not found', 404);
  return ok({ goal: await goalWithProgress(rows[0]) });
}

export async function DELETE(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rowCount } = await query('DELETE FROM goals WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!rowCount) return err('Goal not found', 404);
  return ok({ message: 'Deleted' });
}
