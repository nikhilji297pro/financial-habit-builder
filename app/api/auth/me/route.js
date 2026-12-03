import { requireUser, ok } from '@/lib/auth';
export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  return ok({
    user: {
      id: user.id, fullName: user.full_name, email: user.email, phone: user.phone,
      currency: user.currency, role: user.role, createdAt: user.created_at,
    },
  });
}
