// Optional local alternative to /api/seed (the endpoint is the recommended path
// on Vercel). Usage: DATABASE_URL=... JWT not needed. node scripts/seed.mjs
// It simply calls the same logic by hitting a locally running server:
//   npm run dev   (in another terminal)
//   SEED_URL=http://localhost:3000 SEED_SECRET=... node scripts/seed.mjs
const base = process.env.SEED_URL || 'http://localhost:3000';
const secret = process.env.SEED_SECRET;
if (!secret) { console.error('Set SEED_SECRET env var first.'); process.exit(1); }
const res = await fetch(`${base}/api/seed?secret=${encodeURIComponent(secret)}`);
console.log(await res.text());
if (!res.ok) process.exit(1);
