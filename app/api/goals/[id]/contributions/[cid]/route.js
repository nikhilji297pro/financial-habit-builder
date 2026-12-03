import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';

export async function PUT(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { amount, contributionDate, note } = await req.json();
  if (!(Number(amount) > 0)) return err('Amount must be greater than zero');
  const { rows } = await query(
    'UPDATE goal_contributions SET amount=$1, contribution_date=$2, note=$3 WHERE id=$4 AND goal_id=$5 AND user_id=$6 RETURNING *',
    [amount, contributionDate, note || null, params.cid, params.id, user.id]);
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
