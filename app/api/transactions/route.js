import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '@/lib/constants';
import { readJson, validDate, queryMonthYear } from '@/lib/validate';

export async function GET(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const p = new URL(req.url).searchParams;
  const where = ['user_id = $1'];
  const vals = [user.id];
  const add = (cond, v) => { vals.push(v); where.push(cond.replace('?', `$${vals.length}`)); };

  if (p.get('search')) add('title ILIKE ?', `%${p.get('search')}%`);
  if (p.get('type')) add('type = ?', p.get('type'));
  if (p.get('category')) add('category = ?', p.get('category'));
  if (p.get('from')) add('txn_date >= ?', p.get('from'));
  if (p.get('to')) add('txn_date <= ?', p.get('to'));
  if (p.get('month') && p.get('year')) {
    const { month, year } = queryMonthYear(p);
    add('EXTRACT(MONTH FROM txn_date) = ?', month);
    add('EXTRACT(YEAR FROM txn_date) = ?', year);
  }
  const sortMap = { date_desc: 'txn_date DESC, id DESC', date_asc: 'txn_date ASC, id ASC', amount_desc: 'amount DESC', amount_asc: 'amount ASC' };
  const order = sortMap[p.get('sort')] || sortMap.date_desc;

  const { rows } = await query(
    `SELECT * FROM transactions WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT 500`, vals);

  // Monthly summary over the same filtered set.
  const s = await query(
    `SELECT
       COALESCE(SUM(amount) FILTER (WHERE type='income'),0) AS income,
       COALESCE(SUM(amount) FILTER (WHERE type='expense'),0) AS expenses,
       COUNT(DISTINCT txn_date) FILTER (WHERE type='expense') AS expense_days
     FROM transactions WHERE ${where.join(' AND ')}`, vals);
  const income = Number(s.rows[0].income), expenses = Number(s.rows[0].expenses);
  const top = await query(
    `SELECT category, SUM(amount) AS total FROM transactions WHERE ${where.join(' AND ')} AND type='expense'
     GROUP BY category ORDER BY total DESC LIMIT 1`, vals);

  return ok({
    transactions: rows,
    summary: {
      totalIncome: income, totalExpenses: expenses, netCashFlow: income - expenses,
      avgDailySpend: s.rows[0].expense_days ? expenses / Number(s.rows[0].expense_days) : 0,
      topExpenseCategory: top.rows[0]?.category || null,
    },
  });
}

export async function POST(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { type, title, amount, category, txnDate, paymentMethod, description } = data;
  if (!['income', 'expense'].includes(type)) return err('Type must be income or expense');
  if (!title?.trim()) return err('Title is required');
  if (!(Number(amount) > 0)) return err('Amount must be greater than zero');
  const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  if (!cats.includes(category)) return err('Invalid category');
  if (!validDate(txnDate)) return err('A valid date is required (YYYY-MM-DD)');
  const { rows } = await query(
    `INSERT INTO transactions (user_id,type,title,amount,category,txn_date,payment_method,description)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [user.id, type, title.trim(), amount, category, txnDate, paymentMethod || null, description || null]);
  return ok({ transaction: rows[0] }, 201);
}
