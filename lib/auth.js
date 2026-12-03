import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { query, initDb } from './db';

export const COOKIE_NAME = 'fhb_token';
// Fail closed: a missing secret must never silently fall back to a value an
// attacker can guess (that would allow forging admin tokens).
const secret = () => {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error('JWT_SECRET is not set — add it to .env.local / Vercel Environment Variables');
  return new TextEncoder().encode(value);
};

export async function signToken(user) {
  return new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret());
}

export function setAuthCookie(res, token) {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true, // not readable by page JS -> protects against XSS token theft
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export function clearAuthCookie(res) {
  res.cookies.set(COOKIE_NAME, '', {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 0,
  });
  return res;
}

// Returns the full user row for the logged-in user, or null.
// Loading the row (instead of trusting the token alone) means a disabled
// account stops working immediately.
export async function getCurrentUser() {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    await initDb();
    const { rows } = await query(
      'SELECT id, full_name, email, phone, currency, role, is_active, created_at FROM users WHERE id = $1',
      [Number(payload.sub)]
    );
    const user = rows[0];
    if (!user || !user.is_active) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) };
  return { user };
}

// Role check is enforced on the server for every admin route — never rely on
// the frontend merely hiding the Admin link.
export async function requireAdmin() {
  const { user, error } = await requireUser();
  if (error) return { error };
  if (user.role !== 'admin')
    return { error: NextResponse.json({ error: 'Admin access required' }, { status: 403 }) };
  return { user };
}

export const err = (msg, status = 400) => NextResponse.json({ error: msg }, { status });
export const ok = (data, status = 200) => NextResponse.json(data, { status });
