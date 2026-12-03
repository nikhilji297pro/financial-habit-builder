import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';
import { LIABILITY_CATEGORIES } from '@/lib/constants';

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rows } = await query('SELECT * FROM liabilities WHERE user_id=$1 ORDER BY category, name', [user.id]);
  return ok({ liabilities: rows });
}

export async function POST(req) {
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
    'INSERT INTO liabilities (user_id,name,category,outstanding_amount) VALUES ($1,$2,$3,$4) RETURNING *',
    [user.id, name.trim(), category, outstandingAmount]);
  return ok({ liability: rows[0] }, 201);
}
