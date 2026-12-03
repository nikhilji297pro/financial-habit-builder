import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
export async function DELETE(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rowCount } = await query('DELETE FROM budgets WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!rowCount) return err('Budget not found', 404);
  return ok({ message: 'Deleted' });
}
