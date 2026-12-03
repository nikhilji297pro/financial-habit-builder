import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';

export async function PUT(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { name, description, frequency, reminderTime, targetAmount, isActive } = data;
  if (!name?.trim()) return err('Habit name is required');
  if (!['daily', 'weekly', 'monthly'].includes(frequency)) return err('Invalid frequency');
  const { rows } = await query(
    `UPDATE habits SET name=$1,description=$2,frequency=$3,reminder_time=$4,target_amount=$5,is_active=$6
     WHERE id=$7 AND user_id=$8 RETURNING *`,
    [name.trim(), description || null, frequency, reminderTime || null, targetAmount || null, isActive !== false, params.id, user.id]);
  if (!rows.length) return err('Habit not found', 404);
  return ok({ habit: rows[0] });
}

export async function DELETE(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rowCount } = await query('DELETE FROM habits WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!rowCount) return err('Habit not found', 404);
  return ok({ message: 'Deleted' });
}
