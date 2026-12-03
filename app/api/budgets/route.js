import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { EXPENSE_CATEGORIES } from '@/lib/constants';
import { readJson, queryMonthYear, validMonthYear } from '@/lib/validate';

// Budgets are returned together with the amount actually spent in that
// category/month, so warnings are based on real transactions.
export async function GET(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { month, year } = queryMonthYear(new URL(req.url).searchParams);
  const { rows } = await query(
    `SELECT b.*, COALESCE(SUM(t.amount),0) AS spent
     FROM budgets b
     LEFT JOIN transactions t ON t.user_id = b.user_id AND t.type='expense' AND t.category = b.category
       AND EXTRACT(MONTH FROM t.txn_date) = b.month AND EXTRACT(YEAR FROM t.txn_date) = b.year
     WHERE b.user_id = $1 AND b.month = $2 AND b.year = $3
     GROUP BY b.id ORDER BY b.category`,
    [user.id, month, year]);
  return ok({
    month, year,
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
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { category, monthlyLimit, month, year } = data;
  const now = new Date();
  const m = month === undefined || month === null || month === '' ? now.getMonth() + 1 : Number(month);
  const y = year === undefined || year === null || year === '' ? now.getFullYear() : Number(year);
  if (!EXPENSE_CATEGORIES.includes(category)) return err('Invalid category');
  if (!(Number(monthlyLimit) >= 0)) return err('Limit must be zero or more');
  if (!validMonthYear(m, y)) return err('Valid month (1-12) and year are required');
  const { rows } = await query(
    `INSERT INTO budgets (user_id, category, monthly_limit, month, year) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (user_id, category, month, year) DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit
     RETURNING *`,
    [user.id, category, monthlyLimit, m, y]);
  return ok({ budget: rows[0] }, 201);
}
