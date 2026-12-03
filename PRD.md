# Product Requirements Document (PRD)
## Financial Habit Builder & Wealth Growth Tracker

### 1. Business objectives
Help students, young professionals and beginners build consistent financial habits while tracking income, expenses, budgets, savings goals, assets, liabilities and net worth in one place. The product prioritises (1) functionality, (2) financial accuracy, (3) security, and (4) UX.

### 2. Scope (Phase 1)
Included: registration/login, profile, transactions (income/expense), budgets, habits with recurrence-based streaks, savings goals with contributions, assets/liabilities, net worth and dated wealth snapshots, interactive charts, in-app motivational messages, optional browser notifications while the app is open, feedback, admin panel, PostgreSQL persistence, responsive UI, tests and Vercel deployment.
Excluded: bank integration, transaction imports, trading/payments, AI advice, mobile app, crypto.

### 3. User roles
- **User**: owns only their own financial records.
- **Admin**: read-only platform analytics, user status management and feedback workflow. Admin rights are re-verified on the server for every admin endpoint.

### 4. Functional requirements / modules
| Module | Key requirements |
|---|---|
| Auth | Strong-password registration, duplicate-email check, bcrypt hashing, httpOnly JWT cookie, logout, protected routes, disabled-account lockout |
| Dashboard | Live 8 summary cards, 12-month trend, expense doughnut, goal/habit overview, recent transactions, motivational messages, month/year filter |
| Transactions | CRUD, search, type/category filters, sorting, monthly summary, avg daily spend, top category |
| Budgets | Monthly per-category limits, live spent/remaining/% with warnings |
| Habits | Daily/weekly/monthly recurrence, atomic completion toggle, undo, history, current/best streak, completion rate |
| Goals | Target/date, contributions CRUD, target cap, live progress and remaining amount |
| Wealth | Assets/liabilities CRUD, net worth = assets − liabilities, one snapshot per day, growth vs previous snapshot, 6 charts |
| Profile | Name/phone/currency update applied immediately, secure password change, logout |
| Admin | KPI cards, registration trends, engagement KPIs, user search/status, feedback workflow |
| Feedback | User submission and admin status updates |

### 5. Non-functional requirements
- Next.js 14 App Router; one Vercel deployment (frontend + API routes); PostgreSQL via `pg` with `DATABASE_URL`.
- TLS verification on by default (`DB_SSL_INSECURE=true` only as explicit opt-out).
- Parameterised SQL everywhere; server-side validation; ownership checks on every record; no plaintext passwords; JWT secret required (no fallback).
- Mobile-first responsive layout (390px→1440px), loading/empty/error states, no dead buttons.

### 6. Workflows
Register → log in → add income/expense → set budgets → create habits and complete them → create goals and contribute → record assets/liabilities → take snapshots → review charts → submit feedback. Admin logs in separately to review users and feedback.

### 7. Financial calculation methodology
- Income/expenses: `SUM(amount)` by type and selected period.
- Net savings = income − expenses; savings rate = net savings / income (0 when income is 0).
- Net worth = total assets − total liabilities. Goal savings are **not** assets (no double counting). Investments are a subset of assets.
- Goal % = `floor(saved / target × 100)`, capped at 100; remaining = `max(target − saved, 0)`.
- Habit completion rate = completed required periods / elapsed periods; streaks use local calendar day/ISO week/month keys.
- Historical wealth comes only from real dated snapshots (never fabricated).

### 8. KPIs
Registered users, active users, habit completion rate, average goal completion, completed goals, monthly registrations, transaction/habit/goal counts.

### 9. Assumptions & constraints
Users enter data manually; accuracy depends on their inputs; no bank linking; asset values are manual estimates; Phase 1 history is limited to recorded snapshots; the app is educational, not financial advice.

### 10. Verification
- Production build: `npm run build`.
- API self-test: 89 assertions covering auth, CRUD, filters, ownership, admin RBAC, calculations, validation, streak logic and snapshots.
- Browser self-test: 61 assertions across 10 pages, real UI flows (login, transaction add/delete, habit completion, contribution, snapshot, feedback, profile) and mobile widths 390px/1440px.

### 11. Future enhancements (not in Phase 1)
Bank sync, automated transactions, AI insights, advanced portfolio tools, mobile app.

### 12. Deployment
Vercel project + Vercel Postgres. Env vars: `DATABASE_URL`, `JWT_SECRET`, `SEED_SECRET`. One-time seeding:
`curl -X POST https://<app>.vercel.app/api/seed -H "x-seed-secret: <SEED_SECRET>"`.
Demo: `demo@habit.app / Demo@123`; Admin: `admin@habit.app / Admin@123`.
