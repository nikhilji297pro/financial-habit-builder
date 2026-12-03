import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { readJson, validDate, todayISO } from '@/lib/validate';

async function ownGoal(userId, goalId) {
  const { rows } = await query('SELECT * FROM goals WHERE id=$1 AND user_id=$2', [goalId, userId]);
  return rows[0];
}

export async function GET(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  if (!(await ownGoal(user.id, params.id))) return err('Goal not found', 404);
  const { rows } = await query(
    'SELECT * FROM goal_contributions WHERE goal_id=$1 ORDER BY contribution_date DESC, id DESC', [params.id]);
  return ok({ contributions: rows });
}

export async function POST(req, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const goal = await ownGoal(user.id, params.id);
  if (!goal) return err('Goal not found', 404);
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { amount, contributionDate, note } = data;
  if (!(Number(amount) > 0)) return err('Contribution amount must be greater than zero');
  const date = contributionDate || todayISO();
  if (!validDate(date)) return err('A valid contribution date is required');
  const { rows: sum } = await query('SELECT COALESCE(SUM(amount),0) AS saved FROM goal_contributions WHERE goal_id=$1', [goal.id]);
  if (Number(sum[0].saved) + Number(amount) > Number(goal.target_amount))
    return err('Contribution would exceed the goal target');
  const { rows } = await query(
    'INSERT INTO goal_contributions (user_id,goal_id,amount,contribution_date,note) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [user.id, goal.id, amount, date, note || null]);
  return ok({ contribution: rows[0] }, 201);
}
