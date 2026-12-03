import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireAdmin, err, ok } from '@/lib/auth';

export async function PUT(req, { params }) {
  const { user, error } = await requireAdmin();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { isActive } = data;
  const id = Number(params.id);
  if (!Number.isInteger(id)) return err('Invalid user id');
  if (typeof isActive !== 'boolean') return err('isActive must be true or false');
  if (id === user.id) return err('You cannot change your own account status');
  // An admin must not be able to lock out other admin accounts.
  const target = await query('SELECT role FROM users WHERE id=$1', [id]);
  if (!target.rows.length) return err('User not found', 404);
  if (target.rows[0].role === 'admin') return err('Admin accounts cannot be disabled here');
  const { rows } = await query(
    'UPDATE users SET is_active=$1 WHERE id=$2 RETURNING id, is_active', [isActive, id]);
  if (!rows.length) return err('User not found', 404);
  return ok({ user: rows[0] });
}
