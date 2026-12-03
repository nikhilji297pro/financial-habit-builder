import { query, initDb } from '@/lib/db';
import { requireAdmin, ok } from '@/lib/auth';

// Admin user list — password hashes are never selected.
export async function GET(req) {
  const { error } = await requireAdmin();
  if (error) return error;
  await initDb();
  const search = new URL(req.url).searchParams.get('search') || '';
  const { rows } = await query(
    `SELECT id, full_name, email, phone, currency, role, is_active, created_at
     FROM users WHERE full_name ILIKE $1 OR email ILIKE $1 ORDER BY created_at DESC`,
    [`%${search}%`]);
  return ok({ users: rows });
}
