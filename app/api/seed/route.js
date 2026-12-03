import { runSeed } from '@/lib/seed';
import { err, ok } from '@/lib/auth';

// One-time setup endpoint, protected by SEED_SECRET:
//   visit /api/seed?secret=YOUR_SEED_SECRET once after deployment.
export async function GET(req) {
  const secret = new URL(req.url).searchParams.get('secret');
  if (!process.env.SEED_SECRET) return err('SEED_SECRET is not set on the server', 500);
  if (secret !== process.env.SEED_SECRET) return err('Invalid seed secret', 403);
  const { demoUserId } = await runSeed();
  return ok({
    message: 'Database initialised and demo data created.',
    demoUserId,
    accounts: { demo: 'demo@habit.app / Demo@123', admin: 'admin@habit.app / Admin@123' },
  });
}
