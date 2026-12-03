import bcrypt from 'bcryptjs';
import { query, initDb } from './db';
import { periodKey } from './streaks';

// Creates the demo + admin accounts and the fictional sample data set.
// Idempotent: re-running wipes and recreates ONLY the demo user's data.
export async function runSeed() {
  await initDb();
  const adminHash = await bcrypt.hash('Admin@123', 10);
  await query(
    `INSERT INTO users (full_name, email, password_hash, currency, role)
     VALUES ('Platform Admin', 'admin@habit.app', $1, 'INR', 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin', is_active = TRUE`,
    [adminHash]
  );

  const demoHash = await bcrypt.hash('Demo@123', 10);
  const { rows } = await query(
    `INSERT INTO users (full_name, email, password_hash, phone, currency, role)
     VALUES ('Demo Student', 'demo@habit.app', $1, '9876543210', 'INR', 'user')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_active = TRUE
     RETURNING id`,
    [demoHash]
  );
  const uid = rows[0].id;

  // Clean slate for the demo user's data (children first via CASCADE on user? No —
  // we keep the user row, so delete each child table explicitly).
  for (const t of ['transactions', 'budgets', 'habit_completions', 'habits', 'goal_contributions', 'goals', 'assets', 'liabilities', 'wealth_snapshots', 'feedback'])
    await query(`DELETE FROM ${t} WHERE user_id = $1`, [uid]);

  const now = new Date();
  const y = now.getUTCFullYear(), m = now.getUTCMonth(); // 0-based
  const day = (yy, mm, dd) => new Date(Date.UTC(yy, mm, Math.min(dd, 28))).toISOString().slice(0, 10);
  const thisMonth = (dd) => day(y, m, dd);
  const monthsAgo = (n, dd) => { const d = new Date(Date.UTC(y, m - n, 1)); return day(d.getUTCFullYear(), d.getUTCMonth(), dd); };

  // Sample monthly pattern from the project spec (income 15000, expenses 9000).
  const income = [
    ['Monthly Allowance', 8000, 'Allowance', 2], ['Freelancing Project', 5000, 'Freelancing', 10], ['Other Income', 2000, 'Other', 15],
  ];
  const expenses = [
    ['Groceries & Food', 3000, 'Food', 5], ['Bus & Metro', 1200, 'Transportation', 6], ['Course Books', 2000, 'Education', 8],
    ['Shopping', 1000, 'Shopping', 12], ['Movie & Outing', 800, 'Entertainment', 18], ['Miscellaneous', 1000, 'Other', 20],
  ];
  // This month + two previous months (slight variation) so charts have history.
  for (const [offset, factor] of [[0, 1], [1, 0.93], [2, 0.87]]) {
    const dateFor = offset === 0 ? thisMonth : (dd) => monthsAgo(offset, dd);
    for (const [title, amt, cat, dd] of income)
      await query('INSERT INTO transactions (user_id,type,title,amount,category,txn_date) VALUES ($1,$2,$3,$4,$5,$6)',
        [uid, 'income', title, Math.round(amt * factor), cat, dateFor(dd)]);
    for (const [title, amt, cat, dd] of expenses)
      await query('INSERT INTO transactions (user_id,type,title,amount,category,txn_date) VALUES ($1,$2,$3,$4,$5,$6)',
        [uid, 'expense', title, Math.round(amt * factor), cat, dateFor(dd)]);
  }

  // Budgets for the current month.
  for (const [cat, limit] of [['Food', 3500], ['Transportation', 1500], ['Shopping', 1200], ['Entertainment', 1000]])
    await query('INSERT INTO budgets (user_id, category, monthly_limit, month, year) VALUES ($1,$2,$3,$4,$5)',
      [uid, cat, limit, m + 1, y]);

  // Savings goal: Emergency Fund, target 30000, saved 12000 via 3 contributions.
  const goal = await query(
    'INSERT INTO goals (user_id,name,category,target_amount,target_date,description) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
    [uid, 'Emergency Fund', 'Emergency Fund', 30000, day(y, m + 6, 1), 'Six months of basic expenses as a safety net.']);
  const gid = goal.rows[0].id;
  for (const [amt, off] of [[5000, 2], [4000, 1], [3000, 0]])
    await query('INSERT INTO goal_contributions (user_id,goal_id,amount,contribution_date,note) VALUES ($1,$2,$3,$4,$5)',
      [uid, gid, amt, off === 0 ? thisMonth(3) : monthsAgo(off, 3), 'Monthly saving']);

  // Five habits with a realistic completion history.
  const habitDefs = [
    ['Record daily expenses', 'daily', 'Log every expense before the day ends.', 60],
    ['Save ₹100 daily', 'daily', 'Move ₹100 to savings every day.', 45],
    ['Review weekly spending', 'weekly', 'Look at this week’s spending once.', 30],
    ['Avoid unnecessary purchases', 'daily', 'Skip one impulse buy today.', 30],
    ['Review financial goals', 'monthly', 'Check goal progress every month.', 10],
  ];
  const startDate = monthsAgo(2, 1);
  for (const [name, freq, desc] of habitDefs) {
    const h = await query(
      'INSERT INTO habits (user_id,name,description,frequency,start_date) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [uid, name, desc, freq, startDate]);
    const hid = h.rows[0].id;
    const completions = [];
    if (name === 'Record daily expenses') for (let i = 0; i < 7; i++) completions.push(new Date(now.getTime() - i * 86400000));
    if (name === 'Save ₹100 daily') for (let i = 0; i < 4; i++) completions.push(new Date(now.getTime() - i * 86400000));
    if (name === 'Review weekly spending') for (let i = 0; i < 3; i++) completions.push(new Date(now.getTime() - i * 7 * 86400000));
    if (name === 'Review financial goals') { completions.push(now); completions.push(new Date(Date.UTC(y, m - 1, 15))); }
    for (const d of completions)
      await query('INSERT INTO habit_completions (user_id,habit_id,period_key,completion_date) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
        [uid, hid, periodKey(d, freq), d.toISOString().slice(0, 10)]);
  }

  // Assets 19000, liability 2000 -> net worth 17000.
  for (const [name, cat, val] of [['Cash in hand', 'Cash', 2000], ['Savings Account', 'Bank Savings', 12000], ['Fixed Deposit', 'Fixed Deposit', 5000]])
    await query('INSERT INTO assets (user_id,name,category,current_value) VALUES ($1,$2,$3,$4)', [uid, name, cat, val]);
  await query('INSERT INTO liabilities (user_id,name,category,outstanding_amount) VALUES ($1,$2,$3,$4)',
    [uid, 'Personal Loan', 'Personal Loan', 2000]);

  // Wealth history snapshots (recorded history for the demo — growth chart).
  for (const [off, a, l] of [[2, 14000, 2000], [1, 16500, 2000], [0, 19000, 2000]])
    await query('INSERT INTO wealth_snapshots (user_id,snapshot_date,total_assets,total_liabilities,net_worth) VALUES ($1,$2,$3,$4,$5)',
      [uid, off === 0 ? thisMonth(Math.min(now.getUTCDate(), 28)) : monthsAgo(off, 28), a, l, a - l]);

  return { demoUserId: uid };
}
