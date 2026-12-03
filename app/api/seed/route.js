import { runSeed } from '@/lib/seed';
import { err, ok } from '@/lib/auth';

// One-time setup endpoint. POST only, secret sent in a header (never in the
// URL, where it would leak into Vercel logs, browser history and referrers).
//
//   curl -X POST https://<your-app>.vercel.app/api/seed \
//     -H "x-seed-secret: YOUR_SEED_SECRET"
//
// Re-running is safe: demo sample records are rebuilt, but existing account
// passwords, roles and active status are never overwritten.
export async function POST(req) {
  const secret = req.headers.get('x-seed-secret');
  if (!process.env.SEED_SECRET) return err('SEED_SECRET is not set on the server', 500);
  if (secret !== process.env.SEED_SECRET) return err('Invalid seed secret', 403);
  const { demoUserId } = await runSeed();
  // Never return passwords — credentials are documented in the README.
  return ok({ message: 'Database initialised and demo data created.', demoUserId });
}
