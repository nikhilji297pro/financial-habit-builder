'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Entry point: send logged-in users to the dashboard, everyone else to login.
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    fetch('/api/auth/me').then((r) => router.replace(r.ok ? '/dashboard' : '/login'));
  }, [router]);
  return <p style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Loading…</p>;
}
