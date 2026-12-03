import { query, initDb } from '@/lib/db';
import { requireAdmin, ok } from '@/lib/auth';

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  await initDb();
  const one = async (sql) => Number((await query(sql)).rows[0].c);
  return ok({
    stats: {
      totalUsers: await one('SELECT COUNT(*) AS c FROM users'),
      activeUsers: await one('SELECT COUNT(*) AS c FROM users WHERE is_active = TRUE'),
      totalTransactions: await one('SELECT COUNT(*) AS c FROM transactions'),
      totalHabits: await one('SELECT COUNT(*) AS c FROM habits'),
      totalGoals: await one('SELECT COUNT(*) AS c FROM goals'),
      openFeedback: await one("SELECT COUNT(*) AS c FROM feedback WHERE status = 'open'"),
    },
  });
}
