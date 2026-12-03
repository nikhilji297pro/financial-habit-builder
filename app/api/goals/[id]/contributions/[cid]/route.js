import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { readJson, validDate, todayISO } from '@/lib/validate';

export async function PUT(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { amount, contributionDate, note } = data;
  if (!(Number(amount) > 0)) return err('Amount must be greater than zero');
  const date = contributionDate || todayISO();
  if (!validDate(date)) return err('A valid contribution date is required');

  const goal = await query('SELECT * FROM goals WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!goal.rows.length) return err('Goal not found', 404);
  // Editing a contribution must obey the same target cap as creating one.
  const sum = await query(
    'SELECT COALESCE(SUM(amount),0) AS saved FROM goal_contributions WHERE goal_id=$1 AND id <> $2',
    [params.id, params.cid]);
  if (Number(sum.rows[0].saved) + Number(amount) > Number(goal.rows[0].target_amount))
    return err('Amount would exceed the goal target');

  const { rows } = await query(
    'UPDATE goal_contributions SET amount=$1, contribution_date=$2, note=$3 WHERE id=$4 AND goal_id=$5 AND user_id=$6 RETURNING *',
    [amount, date, note || null, params.cid, params.id, user.id]);
  if (!rows.length) return err('Contribution not found', 404);
  return ok({ contribution: rows[0] });
}

export async function DELETE(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rowCount } = await query(
    'DELETE FROM goal_contributions WHERE id=$1 AND goal_id=$2 AND user_id=$3', [params.cid, params.id, user.id]);
  if (!rowCount) return err('Contribution not found', 404);
  return ok({ message: 'Deleted' });
}
