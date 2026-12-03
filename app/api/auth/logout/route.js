import { ok, clearAuthCookie } from '@/lib/auth';
export async function POST() {
  return clearAuthCookie(ok({ message: 'Logged out' }));
}
