import { query, initDb } from '@/lib/db';
import { requireUser, ok } from '@/lib/auth';
import { wealthSummary } from '@/lib/wealth';

// Stores a dated snapshot of today's real asset/liability totals. History is
// built only from snapshots the user actually takes — never fabricated.
export async function POST() {
  const { user, error } = await requireUser();
  if (error) return error;
  await initDb();
  const s = await wealthSummary(user.id);
  const { rows } = await query(
    'INSERT INTO wealth_snapshots (user_id, total_assets, total_liabilities, net_worth) VALUES ($1,$2,$3,$4) RETURNING *',
    [user.id, s.totalAssets, s.totalLiabilities, s.netWorth]);
  return ok({ snapshot: rows[0] }, 201);
}
