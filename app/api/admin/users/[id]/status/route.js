import { query, initDb } from '@/lib/db';
import { requireAdmin, err, ok } from '@/lib/auth';

export async function PUT(req, { params }) {
  const { user, error } = await requireAdmin();
  if (error) return error;
  await initDb();
  const { isActive } = await req.json();
  if (Number(params.id) === user.id) return err('You cannot disable your own admin account');
  const { rows } = await query(
    'UPDATE users SET is_active=$1 WHERE id=$2 RETURNING id, is_active', [!!isActive, params.id]);
  if (!rows.length) return err('User not found', 404);
  return ok({ user: rows[0] });
}
