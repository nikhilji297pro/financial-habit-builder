// ---------------------------------------------------------------------------
// Habit streak engine.
// A "period" is a day (daily), an ISO week starting Monday (weekly), or a
// calendar month (monthly). Each completed period is stored once in
// habit_completions with a period_key, so duplicates are impossible.
//
// Current streak: consecutive completed periods ending at the current period.
// If the current period is not completed yet, the streak is counted up to the
// previous period (it only breaks once that period has fully passed).
// Best streak: the longest run of consecutive completed periods ever.
// Completion rate: completed periods / periods elapsed since the habit start.
// ---------------------------------------------------------------------------

const DAY = 86400000;
export const toKey = (d) => d.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
export const parseDay = (s) => new Date(`${s}T00:00:00Z`);

export function periodStart(date, frequency) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  if (frequency === 'monthly') return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  if (frequency === 'weekly') {
    const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
    return new Date(d.getTime() - dow * DAY);
  }
  return d;
}

export function addPeriod(start, frequency, n) {
  if (frequency === 'monthly')
    return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + n, 1));
  const days = frequency === 'weekly' ? 7 * n : n;
  return new Date(start.getTime() + days * DAY);
}

export function periodKey(date, frequency) {
  const s = periodStart(date, frequency);
  if (frequency === 'monthly') return s.toISOString().slice(0, 7); // YYYY-MM
  return toKey(s); // daily: the day; weekly: the Monday of that week
}

// completionKeys: Set/array of period_key strings stored for the habit.
export function computeHabitStats(habit, completionKeys, today = new Date()) {
  const freq = habit.frequency;
  const start = periodStart(parseDay(toKey(habit.start_date instanceof Date ? habit.start_date : new Date(habit.start_date))), freq);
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
  if (i >= 0 && !done.has(periods[i])) i -= 1; // current period pending -> check up to previous
  while (i >= 0 && done.has(periods[i])) { currentStreak += 1; i -= 1; }

  return {
    currentStreak,
    bestStreak: best,
    completionRate,
    completedPeriods: completedCount,
    totalPeriods: periods.length,
    doneThisPeriod: done.has(periodKey(today, freq)),
    currentPeriodKey: periodKey(today, freq),
  };
}
