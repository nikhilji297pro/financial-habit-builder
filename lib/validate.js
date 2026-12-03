import { NextResponse } from 'next/server';

// Malformed JSON must be a clean 400, never an unhandled 500.
export async function readJson(req) {
  try {
    const data = await req.json();
    return { data: data && typeof data === 'object' && !Array.isArray(data) ? data : {} };
  } catch {
    return { error: NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 }) };
  }
}

// A SQL DATE must be exactly YYYY-MM-DD and a real calendar date.
export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

// Parse month/year query params safely; invalid values fall back to today.
export function queryMonthYear(params) {
  const now = new Date();
  const month = Number(params.get('month'));
  const year = Number(params.get('year'));
  return {
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : now.getMonth() + 1,
    year: Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : now.getFullYear(),
  };
}

// Validate a month/year supplied in a JSON body.
export function validMonthYear(month, year) {
  const m = Number(month), y = Number(year);
  return Number.isInteger(m) && m >= 1 && m <= 12 && Number.isInteger(y) && y >= 2000 && y <= 2100;
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
