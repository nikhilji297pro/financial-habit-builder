import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '@/lib/constants';
import { readJson, validDate } from '@/lib/validate';

// Ownership is always checked (user_id = current user) so nobody can touch
// another user's records by guessing an id.
export async function PUT(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { type, title, amount, category, txnDate, paymentMethod, description } = data;
  if (!validDate(txnDate)) return err('A valid date is required (YYYY-MM-DD)');
  if (!['income', 'expense'].includes(type)) return err('Invalid type');
  if (!title?.trim()) return err('Title is required');
  if (!(Number(amount) > 0)) return err('Amount must be greater than zero');
  const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!cats.includes(category)) return err('Invalid category');
  const { rows } = await query(
    `UPDATE transactions SET type=$1,title=$2,amount=$3,category=$4,txn_date=$5,payment_method=$6,description=$7
     WHERE id=$8 AND user_id=$9 RETURNING *`,
    [type, title.trim(), amount, category, txnDate, paymentMethod || null, description || null, params.id, user.id]);
  if (!rows.length) return err('Transaction not found', 404);
  return ok({ transaction: rows[0] });
}

export async function DELETE(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rowCount } = await query('DELETE FROM transactions WHERE id=$1 AND user_id=$2', [params.id, user.id]);
  if (!rowCount) return err('Transaction not found', 404);
  return ok({ message: 'Deleted' });
}
