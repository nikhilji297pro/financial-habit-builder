import { query, initDb } from '@/lib/db';
import { requireUser, err, ok } from '@/lib/auth';
import { computeHabitStats } from '@/lib/streaks';

// Returns every habit enriched with live streak statistics.
async function enrichHabits(userId, rows) {
  const out = [];
  for (const h of rows) {
    const c = await query('SELECT period_key FROM habit_completions WHERE habit_id = $1', [h.id]);
    out.push({ ...h, ...computeHabitStats(h, c.rows.map((r) => r.period_key)) });
  }
  return out;
}

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rows } = await query('SELECT * FROM habits WHERE user_id = $1 ORDER BY created_at DESC', [user.id]);
  return ok({ habits: await enrichHabits(user.id, rows) });
}

export async function POST(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { name, description, frequency, startDate, reminderTime, targetAmount } = await req.json();
  if (!name?.trim()) return err('Habit name is required');
  if (!['daily', 'weekly', 'monthly'].includes(frequency)) return err('Invalid frequency');
  const { rows } = await query(
    `INSERT INTO habits (user_id,name,description,frequency,start_date,reminder_time,target_amount)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [user.id, name.trim(), description || null, frequency, startDate || new Date().toISOString().slice(0, 10), reminderTime || null, targetAmount || null]);
  return ok({ habit: rows[0] }, 201);
}
