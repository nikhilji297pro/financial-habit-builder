import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';
import { GOAL_CATEGORIES } from '@/lib/constants';

import { goalWithProgress } from '@/lib/goals';

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rows } = await query('SELECT * FROM goals WHERE user_id=$1 ORDER BY created_at DESC', [user.id]);
  const goals = [];
  for (const g of rows) goals.push(await goalWithProgress(g));
  return ok({ goals });
}

export async function POST(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { name, category, targetAmount, initialSaved, targetDate, description } = data;
  if (!name?.trim()) return err('Goal name is required');
  if (!GOAL_CATEGORIES.includes(category)) return err('Invalid category');
  if (!(Number(targetAmount) > 0)) return err('Target amount must be greater than zero');
  if (initialSaved !== undefined && initialSaved !== null && initialSaved !== '' && !Number.isFinite(Number(initialSaved)))
    return err('Initial saved must be a valid amount');
  if (Number(initialSaved) < 0) return err('Initial saved cannot be negative');
  if (Number(initialSaved) > Number(targetAmount)) return err('Initial saved cannot exceed the target');
  const { rows } = await query(
    'INSERT INTO goals (user_id,name,category,target_amount,target_date,description) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
    [user.id, name.trim(), category, targetAmount, targetDate || null, description || null]);
  const goal = rows[0];
  if (Number(initialSaved) > 0)
    await query('INSERT INTO goal_contributions (user_id,goal_id,amount,note) VALUES ($1,$2,$3,$4)',
      [user.id, goal.id, initialSaved, 'Initial savings']);
  return ok({ goal: await goalWithProgress(goal) }, 201);
}
