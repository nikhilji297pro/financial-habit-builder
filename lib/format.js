import { CURRENCY_SYMBOLS } from './constants';
export const fmtMoney = (n, currency = 'INR') =>
  `${CURRENCY_SYMBOLS[currency] || ''}${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const num = (v) => (v === null || v === undefined ? 0 : Number(v));
