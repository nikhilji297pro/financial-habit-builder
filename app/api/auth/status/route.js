import { getCurrentUser, ok } from '@/lib/auth';

// Lightweight, always-200 check used by the public landing page so an
// anonymous visit does not produce a console error from a 401 response.
export async function GET() {
  const user = await getCurrentUser();
  return ok({ authed: !!user });
}
