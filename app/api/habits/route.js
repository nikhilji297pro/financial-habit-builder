import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';
import { computeHabitStats } from '@/lib/streaks';
import { validDate, todayISO } from '@/lib/validate';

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
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { name, description, frequency, startDate, reminderTime, targetAmount } = data;
  if (!name?.trim()) return err('Habit name is required');
  if (!['daily', 'weekly', 'monthly'].includes(frequency)) return err('Invalid frequency');
  const start = startDate || todayISO();
  if (!validDate(start)) return err('A valid start date is required');
  if (reminderTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) return err('Reminder time must be HH:MM');
  if (targetAmount !== null && targetAmount !== undefined && targetAmount !== '' && !(Number(targetAmount) > 0))
    return err('Target amount must be greater than zero');
  const { rows } = await query(
    `INSERT INTO habits (user_id,name,description,frequency,start_date,reminder_time,target_amount)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [user.id, name.trim(), description || null, frequency, start, reminderTime || null, targetAmount || null]);
  return ok({ habit: rows[0] }, 201);
}
