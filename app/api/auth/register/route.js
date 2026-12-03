import bcrypt from 'bcryptjs';
import { readJson } from '@/lib/validate';
import { query, initDb } from '@/lib/db';
import { err, ok } from '@/lib/auth';
import { CURRENCIES } from '@/lib/constants';

export async function POST(req) {
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { fullName, email, password, confirmPassword, phone, currency } = data;

  // Server-side validation — never trust the frontend alone.
  if (!fullName?.trim()) return err('Full name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) return err('Enter a valid email address');
  if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
    return err('Password must be at least 8 characters and contain a letter and a number');
  if (password !== confirmPassword) return err('Passwords do not match');
  if (currency && !CURRENCIES.includes(currency)) return err('Unsupported currency');

  const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length) return err('An account with this email already exists', 409);

  const hash = await bcrypt.hash(password, 10); // passwords are never stored in plain text
  try {
    const { rows } = await query(
      'INSERT INTO users (full_name, email, password_hash, phone, currency) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [fullName.trim(), email.toLowerCase(), hash, phone || null, currency || 'INR']
    );
    return ok({ id: rows[0].id, message: 'Account created. Please log in.' }, 201);
  } catch (e) {
    // Two simultaneous signups with the same email: report a clean 409.
    if (e.code === '23505') return err('An account with this email already exists', 409);
    throw e;
  }
}
