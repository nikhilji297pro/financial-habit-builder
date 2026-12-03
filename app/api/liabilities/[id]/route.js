import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';
import { LIABILITY_CATEGORIES } from '@/lib/constants';

export async function PUT(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { name, category, outstandingAmount } = data;
  if (!name?.trim()) return err('Liability name is required');
  if (!LIABILITY_CATEGORIES.includes(category)) return err('Invalid category');
  if (!(Number(outstandingAmount) >= 0)) return err('Amount must be zero or more');
  const { rows } = await query(
    'UPDATE liabilities SET name=$1,category=$2,outstanding_amount=$3,updated_at=now() WHERE id=$4 AND user_id=$5 RETURNING *',
    [name.trim(), category, outstandingAmount, params.id, user.id]);
  if (!rows.length) return err('Liability not found', 404);
  return ok({ liability: rows[0] });
}

export async function DELETE(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rowCount } = await query('DELETE FROM liabilities WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!rowCount) return err('Liability not found', 404);
  return ok({ message: 'Deleted' });
}
