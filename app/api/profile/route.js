import bcrypt from 'bcryptjs';
import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { CURRENCIES } from '@/lib/constants';

export async function PUT(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { fullName, phone, currency } = await req.json();
  if (!fullName?.trim()) return err('Full name is required');
  if (currency && !CURRENCIES.includes(currency)) return err('Unsupported currency');
  const { rows } = await query(
    'UPDATE users SET full_name=$1, phone=$2, currency=$3 WHERE id=$4 RETURNING id, full_name, email, phone, currency, role, created_at',
    [fullName.trim(), phone || null, currency || user.currency, user.id]);
  return ok({ user: rows[0] });
}
