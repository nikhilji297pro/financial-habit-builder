# Financial Habit Builder & Wealth Growth Tracker

A complete, production-oriented **full-stack web application** that combines personal
finance tracking with financial **habit building**: income & expense tracking, monthly
budgets, a habit tracker with real streak logic, savings goals with contributions,
asset/liability management, net-worth growth analytics, and an admin panel.

> **One-deployment architecture:** the entire app — pages **and** API — is a single
> Next.js project. Deploy it **once to Vercel** and everything works. No Render, no
> separate backend host, no MongoDB Atlas account. The database is Postgres created
> from inside the same Vercel account (Vercel Postgres / Neon), connected through one
> `DATABASE_URL` environment variable. Tables are created automatically on first run —
> no manual SQL ever.

---

## Features

- **Authentication** — register / login / logout, bcrypt-hashed passwords, JWT in
  httpOnly cookies, protected routes, user & admin roles enforced on the server.
- **Dashboard** — greeting, month selector, 8 live summary cards (income, expenses,
  net savings, assets, liabilities, investments, net worth, savings rate),
  income-vs-expense chart, expense category doughnut, goals & habits overview,
  recent transactions, motivational messages from real activity.
- **Transactions** — full CRUD for income & expenses with categories, search,
  filters (type / category / date), sorting, monthly summary (net cash flow, average
  daily spend, top category). **Budgets** per category & month with spent / remaining /
  % and near-limit & over-budget warnings.
- **Habit Tracker** — 10 suggested habits + custom habits (daily / weekly / monthly),
  one-click completion per period (duplicates impossible), **real streak logic**
  (consecutive completed periods; a missed period breaks the streak), current & best
  streaks, completion rate, completion history, optional browser notifications.
- **Savings Goals** — CRUD + contributions (add / edit / delete, history),
  progress % = saved ÷ target × 100, remaining amount, over-target protection.
  Goal savings are *not* double-counted in net worth.
- **Wealth Analytics** — assets & liabilities CRUD, **Net Worth = Assets − Liabilities**
  computed live, dated **wealth snapshots** (history is only ever real snapshots),
  growth vs previous snapshot (zero/negative baselines handled), net-worth growth
  chart, asset distribution, monthly income/expense/savings trend.
- **Profile & Settings** — edit name/phone/currency, secure password change.
- **Admin Panel** (admin role only, server-enforced) — platform stats, user
  management (search, disable/reactivate), analytics (registration trend, habit
  completion rate, goal completion), feedback & complaint management.
- **Feedback** — users submit feedback/complaints; admins update their status.

## Tech Stack

| Layer     | Technology |
|-----------|------------|
| Framework | Next.js 14 (App Router) — pages + API routes in one project |
| Language  | JavaScript (React 18) |
| Database  | PostgreSQL (Vercel Postgres / Neon) via the `pg` driver |
| Auth      | bcryptjs password hashing + JWT (`jose`) in httpOnly cookies |
| Charts    | Recharts |
| Hosting   | **Vercel only** (single deployment) |

## Folder Structure

```
financial-habit-builder/
├── app/
│   ├── layout.js, page.js, globals.css     # root layout, entry redirect, design system
│   ├── login/  register/                   # auth pages (demo credentials shown on login)
│   ├── (main)/                             # authenticated area (sidebar layout)
│   │   ├── dashboard/  transactions/  habits/  goals/
│   │   ├── wealth/     profile/       admin/   feedback/
│   └── api/                                # REST API (route handlers)
│       ├── auth/ (register, login, logout, me)
│       ├── dashboard/  transactions/  budgets/  habits/ (+ complete, history)
│       ├── goals/ (+ contributions)  assets/  liabilities/  wealth/ (+ snapshot)
│       ├── profile/ (+ change-password)  feedback/
│       ├── admin/ (dashboard, users, analytics, feedback)
│       └── seed/                           # one-time demo-data setup (SEED_SECRET)
├── components/  Charts.js, UserContext.js
├── lib/         db.js (pool + auto schema), auth.js (JWT/cookies/RBAC),
│                streaks.js (streak engine), wealth.js, goals.js, seed.js,
│                constants.js, format.js, api.js
├── scripts/seed.mjs                        # optional local seed helper
├── .env.example
└── package.json
```

**Database tables** (created automatically by `lib/db.js` on first API call):
`users, transactions, budgets, habits, habit_completions, goals,
goal_contributions, assets, liabilities, wealth_snapshots, feedback`.

## Run Locally

```bash
npm install
cp .env.example .env        # fill in DATABASE_URL (any Postgres), JWT_SECRET, SEED_SECRET
npm run dev                 # http://localhost:3000
# seed once (POST + header, not a URL):
curl -X POST http://localhost:3000/api/seed -H "x-seed-secret: YOUR_SEED_SECRET"
```

## Deploy to Vercel (exact steps — no other account needed)

1. Create a free account at **vercel.com** (sign up with GitHub/email).
2. Put this project in a GitHub repo and click **Add New → Project → Import** in
   Vercel — *or* drag-and-drop the project folder / use `npx vercel` from this folder.
3. In the Vercel project: **Storage → Create Database → Postgres** (Neon). Vercel
   creates the database under the same account and sets connection variables
   automatically. Make sure a variable named **`DATABASE_URL`** exists in
   **Settings → Environment Variables** (copy the value of `POSTGRES_URL` into
   `DATABASE_URL` if needed).
4. In **Settings → Environment Variables** also add:
   - `JWT_SECRET` — any long random string
   - `SEED_SECRET` — any secret string you choose
5. Click **Deploy**. Wait for the build to finish — you get a live
   `https://your-project.vercel.app` URL. Frontend **and** backend are live together.
6. Seed the database **once** from a terminal (the secret never goes in the URL):
   ```bash
   curl -X POST https://your-project.vercel.app/api/seed \
     -H "x-seed-secret: YOUR_SEED_SECRET"
   ```
   It creates the tables (automatic), the demo account with sample data, and the
   admin account. Re-running is safe — it never resets existing passwords.
7. Go to the site and log in.

## Demo Credentials (fictional sample data)

| Account | Email | Password |
|---------|-------|----------|
| Demo user | `demo@habit.app` | `Demo@123` |
| Admin | `admin@habit.app` | `Admin@123` |

The demo user is seeded with the spec's sample student data: monthly income ₹15,000
(Allowance ₹8,000 + Freelancing ₹5,000 + Other ₹2,000), expenses ₹9,000, an Emergency
Fund goal (₹12,000 of ₹30,000 = 40%), 5 habits with real completion history, assets
₹19,000, a ₹2,000 personal loan → **net worth ₹17,000**, plus wealth snapshots so the
growth chart works immediately.

## Key Business Rules

- Savings Rate = Net Savings ÷ Total Income × 100 (division-by-zero guarded).
- Net Worth = Σ assets − Σ liabilities, always computed live.
- Goal % = Σ contributions ÷ target × 100; contributions may not exceed the target.
- Habit streaks count **consecutive completed periods** (day / ISO week / month);
  the current period being pending does not break a streak until it ends, and each
  period can be completed only once (`UNIQUE(habit_id, period_key)`).
- Wealth history comes only from snapshots actually taken — never fabricated.

## Notes

- This app is an educational project, not a certified financial advisory service.
- Phase 1 excludes bank integration, trading, payments and AI advice by design.
