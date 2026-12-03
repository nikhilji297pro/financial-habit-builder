import { query, initDb } from '@/lib/db';
import { requireAdmin, ok } from '@/lib/auth';

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  await initDb();
  const { rows } = await query(
    `SELECT f.*, u.full_name, u.email FROM feedback f JOIN users u ON u.id = f.user_id
     ORDER BY f.created_at DESC LIMIT 200`);
  return ok({ feedback: rows });
}
