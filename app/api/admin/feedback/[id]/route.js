import { query, initDb } from '@/lib/db';
import { requireAdmin, err, ok } from '@/lib/auth';

export async function PUT(req, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;
  await initDb();
  const { status } = await req.json();
  if (!['open', 'in-progress', 'resolved'].includes(status)) return err('Invalid status');
  const { rows } = await query('UPDATE feedback SET status=$1 WHERE id=$2 RETURNING *', [status, params.id]);
  if (!rows.length) return err('Feedback not found', 404);
  return ok({ feedback: rows[0] });
}
