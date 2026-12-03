// ---------------------------------------------------------------------------
// Habit streak engine.
// A "period" is a day (daily), an ISO week starting Monday (weekly), or a
// calendar month (monthly). Each completed period is stored once in
// habit_completions with a period_key, so duplicates are impossible.
//
// IMPORTANT: all keys are built from LOCAL calendar dates. Using toISOString()
// here shifts dates by a day in timezones such as IST, which silently breaks
// streaks. Both the completion route and this module use these same helpers.
//
// Current streak: consecutive completed periods ending at the current period.
// If the current period is not completed yet, the streak is counted up to the
// previous period (it only breaks once that period has fully passed).
// Best streak: the longest run of consecutive completed periods ever.
// Completion rate: completed periods / periods elapsed since the habit start.
// ---------------------------------------------------------------------------

const pad = (n) => String(n).padStart(2, '0');

// YYYY-MM-DD from a Date using its local calendar components.
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Parse 'YYYY-MM-DD' as a LOCAL calendar date (new Date('YYYY-MM-DD') is UTC).
export function parseDay(s) {
  if (s instanceof Date) return new Date(s.getFullYear(), s.getMonth(), s.getDate());
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function periodStart(date, frequency) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (frequency === 'monthly') return new Date(d.getFullYear(), d.getMonth(), 1);
  if (frequency === 'weekly') {
    const dow = (d.getDay() + 6) % 7; // Monday = 0
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
  }
  return d;
}

export function addPeriod(start, frequency, n) {
  if (frequency === 'monthly') return new Date(start.getFullYear(), start.getMonth() + n, 1);
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + (frequency === 'weekly' ? 7 * n : n));
}

export function periodKey(date, frequency) {
  const s = periodStart(date, frequency);
  if (frequency === 'monthly') return `${s.getFullYear()}-${pad(s.getMonth() + 1)}`; // YYYY-MM
  return toKey(s); // daily: the day; weekly: the Monday of that week
}

// Normalize a Date returned by pg (local midnight) or a SQL date string into
// a local calendar date, then build its period key.
export function dateToPeriodKey(value, frequency) {
  return periodKey(parseDay(value), frequency);
}

// completionKeys: Set/array of period_key strings stored for the habit.
export function computeHabitStats(habit, completionKeys, today = new Date()) {
  const freq = habit.frequency;
  const start = periodStart(parseDay(habit.start_date), freq);
  const current = periodStart(today, freq);
  const done = new Set(completionKeys);

  // All periods from the habit's start period through the current period.
  const periods = [];
  for (let p = start; p <= current; p = addPeriod(p, freq, 1)) periods.push(periodKey(p, freq));

  const completedCount = periods.filter((k) => done.has(k)).length;
  const completionRate = periods.length ? Math.round((completedCount / periods.length) * 100) : 0;

  // Best streak: longest consecutive run anywhere in the elapsed periods.
  let best = 0, run = 0;
  for (const k of periods) { run = done.has(k) ? run + 1 : 0; best = Math.max(best, run); }

  // Current streak: walk backwards from the current period; if the current
  // period is still pending, start from the previous one (streak not broken yet).
  let currentStreak = 0;
  let i = periods.length - 1;
  if (i >= 0 && !done.has(periods[i])) i -= 1;
  while (i >= 0 && done.has(periods[i])) { currentStreak += 1; i -= 1; }

  const currentPeriodKey = periodKey(today, freq);
  return {
    currentStreak,
    bestStreak: best,
    completionRate,
    completedPeriods: completedCount,
    totalPeriods: periods.length,
    doneThisPeriod: done.has(currentPeriodKey),
    currentPeriodKey,
  };
}
