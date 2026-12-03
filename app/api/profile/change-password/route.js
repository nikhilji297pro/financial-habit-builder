import bcrypt from 'bcryptjs';
import { readJson } from '@/lib/validate';
import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';

export async function POST(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { currentPassword, newPassword } = data;
  const { rows } = await query('SELECT password_hash FROM users WHERE id=$1', [user.id]);
  if (!(await bcrypt.compare(currentPassword || '', rows[0].password_hash)))
    return err('Current password is incorrect', 401);
  if (!newPassword || newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword))
    return err('New password must be at least 8 characters and contain a letter and a number');
  await query('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(newPassword, 10), user.id]);
  return ok({ message: 'Password changed successfully' });
}
