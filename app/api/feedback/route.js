import { query, initDb } from '@/lib/db';
import { readJson } from '@/lib/validate';
import { requireUser, err, ok } from '@/lib/auth';

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { rows } = await query('SELECT * FROM feedback WHERE user_id=$1 ORDER BY created_at DESC', [user.id]);
  return ok({ feedback: rows });
}

export async function POST(req) {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const { data, error: jsonError } = await readJson(req);
  if (jsonError) return jsonError;
  const { subject, message } = data;
  if (!subject?.trim() || !message?.trim()) return err('Subject and message are required');
  const { rows } = await query(
    'INSERT INTO feedback (user_id, subject, message) VALUES ($1,$2,$3) RETURNING *',
    [user.id, subject.trim(), message.trim()]);
  return ok({ feedback: rows[0] }, 201);
}
