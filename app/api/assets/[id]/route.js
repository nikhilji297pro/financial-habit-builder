import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';
import { ASSET_CATEGORIES } from '@/lib/constants';

export async function PUT(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { name, category, currentValue, acquisitionDate, description } = data;
  if (!name?.trim()) return err('Asset name is required');
  if (!ASSET_CATEGORIES.includes(category)) return err('Invalid category');
  if (!(Number(currentValue) >= 0)) return err('Value must be zero or more');
  const { rows } = await query(
    `UPDATE assets SET name=$1,category=$2,current_value=$3,acquisition_date=$4,description=$5,updated_at=now()
     WHERE id=$6 AND user_id=$7 RETURNING *`,
    [name.trim(), category, currentValue, acquisitionDate || null, description || null, params.id, user.id]);
  if (!rows.length) return err('Asset not found', 404);
  return ok({ asset: rows[0] });
}

export async function DELETE(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rowCount } = await query('DELETE FROM assets WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!rowCount) return err('Asset not found', 404);
  return ok({ message: 'Deleted' });
}
