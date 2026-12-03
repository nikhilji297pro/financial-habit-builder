import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';
import { ASSET_CATEGORIES } from '@/lib/constants';

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rows } = await query('SELECT * FROM assets WHERE user_id=$1 ORDER BY category, name', [user.id]);
  return ok({ assets: rows });
}

export async function POST(req) {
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
    'INSERT INTO assets (user_id,name,category,current_value,acquisition_date,description) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
    [user.id, name.trim(), category, currentValue, acquisitionDate || null, description || null]);
  return ok({ asset: rows[0] }, 201);
}
