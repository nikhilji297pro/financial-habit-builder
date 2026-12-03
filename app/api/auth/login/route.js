import bcrypt from 'bcryptjs';
import { readJson } from '@/lib/validate';
import { query, initDb } from '@/lib/db';
import { err, ok, signToken, setAuthCookie } from '@/lib/auth';

export async function POST(req) {
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { email, password } = data;
  if (!email || !password) return err('Email and password are required');

  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
  const user = rows[0];
  // Same message for unknown email and wrong password (don't leak which one failed).
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    return err('Invalid email or password', 401);
  if (!user.is_active) return err('This account has been disabled by an administrator', 403);

  const token = await signToken(user);
  return setAuthCookie(ok({ user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role } }), token);
}
