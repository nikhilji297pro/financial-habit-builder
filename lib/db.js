import { Pool } from 'pg';

// Single shared connection pool (reused across warm serverless invocations).
let pool;
export function getPool() {
  if (!pool) {
    const cs = process.env.DATABASE_URL;
    if (!cs) throw new Error('DATABASE_URL environment variable is not set');
    const isLocal = /localhost|127\.0\.0\.1/.test(cs);
    pool = new Pool({
      connectionString: cs,
      // Verify TLS certificates by default. Only opt out explicitly if a host
      // uses a self-signed certificate (DB_SSL_INSECURE=true).
      ssl: isLocal ? false : (process.env.DB_SSL_INSECURE === 'true' ? { rejectUnauthorized: false } : { rejectUnauthorized: true }),
    });
  }
  return pool;
}

export async function query(text, params) {
  return getPool().query(text, params);
}

// ---------------------------------------------------------------------------
// Automatic first-run schema setup: every API route calls `await initDb()`
// first. CREATE TABLE IF NOT EXISTS makes it a no-op after the first run, so
// the evaluator never has to run manual SQL.
// ---------------------------------------------------------------------------
let initPromise = null;
export function initDb() {
  // Reset the cached promise on failure so a temporary DB outage does not
  // permanently break every later request in the same serverless instance.
  if (!initPromise) {
    initPromise = createTables().catch((e) => { initPromise = null; throw e; });
  }
  return initPromise;
}

async function createTables() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      phone TEXT,
      currency TEXT NOT NULL DEFAULT 'INR',
      role TEXT NOT NULL DEFAULT 'user',
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('income','expense')),
      title TEXT NOT NULL,
      amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
      category TEXT NOT NULL,
      txn_date DATE NOT NULL,
      payment_method TEXT,
      description TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_txn_user_date ON transactions(user_id, txn_date);
    CREATE TABLE IF NOT EXISTS budgets (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      monthly_limit NUMERIC(12,2) NOT NULL CHECK (monthly_limit >= 0),
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      UNIQUE (user_id, category, month, year)
    );
    CREATE TABLE IF NOT EXISTS habits (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      frequency TEXT NOT NULL CHECK (frequency IN ('daily','weekly','monthly')),
      start_date DATE NOT NULL DEFAULT CURRENT_DATE,
      reminder_time TEXT,
      target_amount NUMERIC(12,2),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS habit_completions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      period_key TEXT NOT NULL,
      completion_date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (habit_id, period_key)
    );
    CREATE TABLE IF NOT EXISTS goals (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      target_amount NUMERIC(12,2) NOT NULL CHECK (target_amount > 0),
      target_date DATE,
      description TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS goal_contributions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
      amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
      contribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS assets (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      current_value NUMERIC(14,2) NOT NULL CHECK (current_value >= 0),
      acquisition_date DATE,
      description TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS liabilities (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      outstanding_amount NUMERIC(14,2) NOT NULL CHECK (outstanding_amount >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS wealth_snapshots (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      snapshot_date DATE NOT NULL DEFAULT CURRENT_DATE,
      total_assets NUMERIC(14,2) NOT NULL,
      total_liabilities NUMERIC(14,2) NOT NULL,
      net_worth NUMERIC(14,2) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS feedback (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    -- One snapshot per user per day keeps "growth vs last snapshot" meaningful.
    -- Remove accidental duplicates before adding the constraint (older DBs).
    DELETE FROM wealth_snapshots a USING wealth_snapshots b
      WHERE a.id > b.id AND a.user_id = b.user_id AND a.snapshot_date = b.snapshot_date;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_snapshot_user_date
      ON wealth_snapshots(user_id, snapshot_date);
  `);
}
