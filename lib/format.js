import { CURRENCY_SYMBOLS } from './constants';

// Money: never let a bad value render as "₹NaN", and always show 2 decimals.
export const fmtMoney = (n, currency = 'INR') => {
  const value = Number(n);
  const safe = Number.isFinite(value) ? value : 0;
  return `${CURRENCY_SYMBOLS[currency] || ''}${safe.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// A bare SQL DATE must be read as a calendar date, not UTC midnight
// (otherwise it renders one day earlier in UTC- timezones).
export const fmtDate = (d) => {
  if (!d) return '—';
  const raw = typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T12:00:00` : d;
  return new Date(raw).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const num = (v) => (v === null || v === undefined || v === '' ? 0 : Number(v));
