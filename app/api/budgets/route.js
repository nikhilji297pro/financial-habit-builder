import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { EXPENSE_CATEGORIES } from '@/lib/constants';

// Budgets are returned together with the amount actually spent in that
// category/month, so warnings are based on real transactions.
export async function GET(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const p = new URL(req.url).searchParams;
  const now = new Date();
  const month = Number(p.get('month') || now.getUTCMonth() + 1);
  const year = Number(p.get('year') || now.getUTCFullYear());
  const { rows } = await query(
    `SELECT b.*, COALESCE(SUM(t.amount),0) AS spent
     FROM budgets b
     LEFT JOIN transactions t ON t.user_id = b.user_id AND t.type='expense' AND t.category = b.category
       AND EXTRACT(MONTH FROM t.txn_date) = b.month AND EXTRACT(YEAR FROM t.txn_date) = b.year
     WHERE b.user_id = $1 AND b.month = $2 AND b.year = $3
     GROUP BY b.id ORDER BY b.category`,
    [user.id, month, year]);
  return ok({
    budgets: rows.map((b) => {
      const limit = Number(b.monthly_limit), spent = Number(b.spent);
      return { ...b, monthly_limit: limit, spent, remaining: limit - spent, percent: limit ? Math.round((spent / limit) * 100) : 0 };
    }),
  });
}

export async function POST(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { category, monthlyLimit, month, year } = await req.json();
  if (!EXPENSE_CATEGORIES.includes(category)) return err('Invalid category');
  if (!(Number(monthlyLimit) >= 0)) return err('Limit must be zero or more');
  const { rows } = await query(
    `INSERT INTO budgets (user_id, category, monthly_limit, month, year) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (user_id, category, month, year) DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit
     RETURNING *`,
    [user.id, category, monthlyLimit, month, year]);
  return ok({ budget: rows[0] }, 201);
}
