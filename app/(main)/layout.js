'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { UserContext } from '@/components/UserContext';

const LINKS = [
  ['/dashboard', '📊 Dashboard'],
  ['/transactions', '💸 Transactions'],
  ['/habits', '🔥 Habit Tracker'],
  ['/goals', '🎯 Savings Goals'],
  ['/wealth', '📈 Wealth Analytics'],
  ['/feedback', '✉️ Feedback'],
  ['/profile', '⚙️ Profile & Settings'],
];

// Authenticated shell: verifies the session, renders the sidebar layout and
// shares the logged-in user (incl. currency) with every page via context.
export default function MainLayout({ children }) {
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    api('/api/auth/me').then((d) => setUser(d.user)).catch(() => router.replace('/login'));
  }, [router]);

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/login');
  }

  if (!user) return <p style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Loading…</p>;

  return (
    <UserContext.Provider value={{
      ...user,
      // Lets the profile page apply a currency/name change immediately,
      // without waiting for a full page reload.
      refresh: async () => { const d = await api('/api/auth/me'); setUser(d.user); },
    }}>
      <div className="shell">
        <aside className={`sidebar ${open ? 'open' : ''}`}>
          <div className="logo">💰 Financial Habit Builder</div>
          <nav onClick={() => setOpen(false)}>
            {LINKS.map(([href, label]) => (
              <Link key={href} href={href} className={pathname === href ? 'active' : ''}>{label}</Link>
            ))}
            {user.role === 'admin' && (
              <Link href="/admin" className={pathname === '/admin' ? 'active' : ''}>🛡️ Admin Panel</Link>
            )}
          </nav>
          <div className="userbox">
            <div style={{ color: '#fff', fontWeight: 700 }}>{user.fullName}</div>
            <div style={{ color: '#93C5FD', fontSize: 12.5 }}>{user.email}</div>
            <button className="btn secondary small" style={{ marginTop: 10 }} onClick={logout}>Logout</button>
          </div>
        </aside>
        <div className="main">
          <button className="hamburger" onClick={() => setOpen(!open)}>☰ Menu</button>
          {children}
        </div>
      </div>
    </UserContext.Provider>
  );
}
