'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import './landing.css';

const ICONS = {
  spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="M19 17l.6 1.4L21 19l-1.4.6L19 21l-.6-1.4L17 19l1.4-.6L19 17Z" /></>,
  wallet: <><path d="M3 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v1" /><path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3" /><path d="M21 10h-5a2 2 0 0 0 0 4h5v-4Z" /></>,
  chart: <><path d="M3 3v18h18" /><rect x="7" y="12" width="3" height="5" rx="1" /><rect x="12" y="8" width="3" height="9" rx="1" /><rect x="17" y="5" width="3" height="12" rx="1" /></>,
  flame: <><path d="M12 22c4 0 7-2.7 7-6.5 0-3.2-2-5.5-4-7-.3 2-1.2 3-2.4 3.6C12 9.5 12.5 7.5 11 5 9 8 5 10 5 15.5 5 19.3 8 22 12 22Z" /><path d="M12 22c2 0 3.5-1.4 3.5-3.2 0-1.6-1-2.8-2.4-3.8-.2 1.2-.8 1.9-1.6 2.3-.6-1-.4-2.2-1.2-3.3-1.3 1.8-2.3 3.2-2.3 5C7.9 20.6 9.5 22 12 22Z" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  trend: <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>,
  layout: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M9 9v12" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  check: <><path d="m5 12 4 4L19 6" /></>,
  arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  close: <><path d="M6 6l12 12M18 6 6 18" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
};

function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

const FEATURES = [
  { icon: 'layout', title: 'Your whole money life, one view', body: 'Eight live insights — income, expenses, savings, assets, liabilities, investments, net worth and savings rate — updated the moment you log something.' },
  { icon: 'wallet', title: 'Budgets that keep you honest', body: 'Set monthly limits per category and see spent, remaining and usage at a glance, with gentle alerts before you cross the line.' },
  { icon: 'flame', title: 'Habits with real streaks', body: 'Daily, weekly or monthly habits with one-tap completion. Miss a period and the streak breaks — because real progress should mean something.' },
  { icon: 'target', title: 'Goals worth saving for', body: 'Build an emergency fund or a dream trip with contributions, live progress and the exact amount left to go. No double-counting in net worth.' },
  { icon: 'trend', title: 'Wealth, measured properly', body: 'Net worth is always assets minus liabilities. Dated snapshots capture genuine growth over time — no invented numbers, no guesswork.' },
  { icon: 'shield', title: 'Private by design', body: 'Secure sign-in, hashed passwords, httpOnly sessions and server-enforced roles. Your financial data lives in your own database, not a third party.' },
];

const STEPS = [
  { n: '01', icon: 'users', title: 'Create your space', body: 'Sign up in under a minute. No bank linking, no paperwork, no credit card — just a clean slate for your money habits.' },
  { n: '02', icon: 'calendar', title: 'Log, track, repeat', body: 'Add income and expenses, set a few budgets and tap your habits. We handle the maths, streaks and category totals for you.' },
  { n: '03', icon: 'trend', title: 'Watch it compound', body: 'Contribute to goals, snapshot your wealth and see the trend line rise as small, consistent actions add up over months.' },
];

const FAQS = [
  {
    q: 'Do I need to connect my bank account?',
    a: 'No. Everything is entered manually on purpose. That keeps the setup simple and your financial data entirely under your control — no bank credentials, no syncing permissions.',
  },
  {
    q: 'Is it really free?',
    a: 'Yes. There are no paid tiers and no card required. You can run it locally or deploy the single Next.js project once to Vercel with your own Postgres database.',
  },
  {
    q: 'Can I use it on my phone?',
    a: 'Absolutely. The dashboard, charts, habit tracker and forms are fully responsive, so you can log a coffee or check a streak from your phone.',
  },
  {
    q: 'Is this financial advice?',
    a: 'No. Financial Habit Builder is an educational tool for tracking and building better habits. It is not a certified financial advisory service.',
  },
];

const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
const BARS = [
  { income: 52, expense: 38 },
  { income: 60, expense: 46 },
  { income: 48, expense: 40 },
  { income: 72, expense: 44 },
  { income: 66, expense: 52 },
  { income: 88, expense: 50 },
];

function ProductMock() {
  return (
    <div className="lp-mock" role="img" aria-label="Preview of the Financial Habit Builder dashboard showing cash flow, spending mix, habits and a savings goal">
      <div className="lp-mock-bar">
        <div className="lp-dots"><i /><i /><i /></div>
        <span>Overview · September</span>
        <div className="lp-avatar">AS</div>
      </div>
      <div className="lp-mock-body">
        <div className="lp-mock-stats">
          <div className="lp-mini"><span>Income</span><strong>₹15,000</strong><em className="lp-up">+12.4%</em></div>
          <div className="lp-mini"><span>Expenses</span><strong>₹9,000</strong><em className="lp-down">−3.1%</em></div>
          <div className="lp-mini"><span>Net savings</span><strong>₹6,000</strong><em className="lp-up">+21.8%</em></div>
          <div className="lp-mini"><span>Net worth</span><strong>₹17,000</strong><em className="lp-up">+18.0%</em></div>
        </div>
        <div className="lp-mock-panels">
          <div className="lp-panel lp-panel-chart">
            <div className="lp-panel-head"><b>Cash flow</b><span>Last 6 months</span></div>
            <div className="lp-legend"><i className="lp-legend-blue" />Income<i className="lp-legend-sky" />Expenses</div>
            <div className="lp-bars">
              {BARS.map((b, i) => (
                <div className="lp-bar-group" key={MONTHS[i]}>
                  <div className="lp-bar-pair">
                    <div className="lp-bar income" style={{ height: `${b.income}%` }} />
                    <div className="lp-bar expense" style={{ height: `${b.expense}%` }} />
                  </div>
                  <small>{MONTHS[i]}</small>
                </div>
              ))}
            </div>
          </div>
          <div className="lp-panel lp-panel-donut">
            <div className="lp-panel-head"><b>Spending mix</b></div>
            <div className="lp-donut"><div className="lp-donut-inner"><small>Total spent</small><strong>₹9,000</strong></div></div>
            <div className="lp-donut-legend">
              <div><i className="lp-dot-blue" />Housing<span>45%</span></div>
              <div><i className="lp-dot-green" />Food<span>25%</span></div>
              <div><i className="lp-dot-amber" />Transport<span>18%</span></div>
              <div><i className="lp-dot-slate" />Other<span>12%</span></div>
            </div>
          </div>
        </div>
        <div className="lp-mock-panels lp-mock-panels-bottom">
          <div className="lp-panel">
            <div className="lp-panel-head"><b>Habit streaks</b><span>This week</span></div>
            <div className="lp-habit-row"><span className="lp-habit-check">✓</span>Read 20 minutes <strong className="lp-streak">🔥 12 days</strong></div>
            <div className="lp-habit-row"><span className="lp-habit-check">✓</span>Move my body <strong className="lp-streak">🔥 8 days</strong></div>
            <div className="lp-habit-row"><span className="lp-habit-check lp-habit-pending">·</span>Weekly review <strong className="lp-streak">Due today</strong></div>
          </div>
          <div className="lp-panel">
            <div className="lp-panel-head"><b>Emergency fund</b><span>40%</span></div>
            <div className="lp-goal-amount"><strong>₹12,000</strong><span>of ₹30,000</span></div>
            <div className="lp-progress"><span style={{ width: '40%' }} /></div>
            <div className="lp-goal-foot"><span>₹18,000 to go</span><span>On track</span></div>
          </div>
        </div>
      </div>
      <div className="lp-float lp-float-one"><span className="lp-float-icon">🔥</span><div><b>12-day streak</b><small>Consistency is paying off</small></div></div>
      <div className="lp-float lp-float-two"><span className="lp-float-icon green">↗</span><div><b>Net worth up 18%</b><small>Real snapshots, real growth</small></div></div>
    </div>
  );
}

function WealthVisual() {
  return (
    <div className="lp-wealth-card" role="img" aria-label="Net worth growth chart rising steadily over six months">
      <div className="lp-wealth-head">
        <div><span className="lp-card-label">Net worth</span><strong>₹17,000</strong><small className="lp-up">↗ +18.0% vs last snapshot</small></div>
        <span className="lp-pill">This year</span>
      </div>
      <svg className="lp-linechart" viewBox="0 0 540 240" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="lpArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[40, 90, 140, 190].map((y) => <line key={y} x1="0" y1={y} x2="540" y2={y} stroke="#E8EDF5" strokeWidth="1" strokeDasharray="4 5" />)}
        <path d="M0 200 C60 195 80 180 120 176 C170 171 190 150 240 148 C290 146 305 125 350 112 C400 98 425 92 470 70 C500 56 520 48 540 34 L540 240 L0 240 Z" fill="url(#lpArea)" />
        <path d="M0 200 C60 195 80 180 120 176 C170 171 190 150 240 148 C290 146 305 125 350 112 C400 98 425 92 470 70 C500 56 520 48 540 34" fill="none" stroke="#2563EB" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="540" cy="34" r="6" fill="#fff" stroke="#2563EB" strokeWidth="3.5" />
      </svg>
      <div className="lp-chart-months"><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span></div>
      <div className="lp-wealth-split">
        <div><span>Assets</span><strong>₹19,000</strong></div>
        <div><span>Liabilities</span><strong>₹2,000</strong></div>
        <div><span>Savings rate</span><strong>40%</strong></div>
      </div>
    </div>
  );
}

export default function Home() {
  const [authed, setAuthed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch('/api/auth/status').then((r) => r.json()).then((d) => setAuthed(!!d.authed)).catch(() => setAuthed(false));
  }, []);

  const primaryHref = authed ? '/dashboard' : '/register';
  const primaryLabel = authed ? 'Go to dashboard' : 'Start building free';

  return (
    <div className="lp">
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-inner">
          <Link href="/" className="lp-brand" onClick={() => setMenuOpen(false)}>
            <span className="lp-brand-mark"><Icon name="spark" size={19} /></span>
            <span>FinHabit<small>by Financial Habit Builder</small></span>
          </Link>
          <nav className="lp-nav-links" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#insights">Insights</a>
            <a href="#how-it-works">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="lp-nav-actions">
            <Link href={authed ? '/dashboard' : '/login'} className="lp-nav-login">{authed ? 'Dashboard' : 'Log in'}</Link>
            <Link href={primaryHref} className="lp-btn lp-btn-sm">{primaryLabel}<Icon name="arrow" size={16} /></Link>
          </div>
          <button className="lp-menu-btn" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
          </button>
        </div>
        {menuOpen && (
          <nav className="lp-mobile-menu" aria-label="Mobile navigation">
            <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
            <a href="#insights" onClick={() => setMenuOpen(false)}>Insights</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
            <Link href={authed ? '/dashboard' : '/login'} onClick={() => setMenuOpen(false)}>{authed ? 'Dashboard' : 'Log in'}</Link>
            <Link href={primaryHref} className="lp-btn lp-btn-sm" onClick={() => setMenuOpen(false)}>{primaryLabel}</Link>
          </nav>
        )}
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero-glow lp-hero-glow-a" /><div className="lp-hero-glow lp-hero-glow-b" />
          <div className="lp-wrap lp-hero-inner">
            <div className="lp-hero-copy">
              <span className="lp-eyebrow"><Icon name="spark" size={14} /> Built for students & young professionals</span>
              <h1>Small money habits.<br /><span className="lp-grad">Serious wealth growth.</span></h1>
              <p className="lp-lead">Track every rupee, build habits that stick and watch your net worth grow — all in one calm, focused place. No spreadsheets. No bank logins. Just progress you can see.</p>
              <div className="lp-cta-row">
                <Link href={primaryHref} className="lp-btn lp-btn-lg">{primaryLabel}<Icon name="arrow" size={18} /></Link>
                <a href="#how-it-works" className="lp-btn lp-btn-ghost">See how it works</a>
              </div>
              <p className="lp-note"><Icon name="check" size={15} /> Free to start <span>·</span> Setup in 2 minutes <span>·</span> No credit card</p>
              <div className="lp-hero-proof">
                <div><strong>8</strong><span>live insights</span></div>
                <div><strong>10</strong><span>guided habits</span></div>
                <div><strong>1</strong><span>simple dashboard</span></div>
              </div>
            </div>
            <div className="lp-hero-visual">
              <ProductMock />
            </div>
          </div>
        </section>

        <div className="lp-strip">
          <div className="lp-wrap lp-strip-inner">
            <span>Everything in one place</span>
            <div><Icon name="wallet" size={18} /> Income & expenses</div>
            <div><Icon name="calendar" size={18} /> Monthly budgets</div>
            <div><Icon name="flame" size={18} /> Habit streaks</div>
            <div><Icon name="target" size={18} /> Savings goals</div>
            <div><Icon name="trend" size={18} /> Net-worth growth</div>
          </div>
        </div>

        <section className="lp-section" id="features">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <span className="lp-eyebrow">The toolkit</span>
              <h2>One place for your <span className="lp-grad">whole money life.</span></h2>
              <p>Powerful enough to give you the full picture, simple enough to use every single day.</p>
            </div>
            <div className="lp-feature-grid">
              {FEATURES.map((f) => (
                <article className="lp-feature" key={f.title}>
                  <span className="lp-feature-icon"><Icon name={f.icon} size={24} /></span>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-section-tint" id="insights">
          <div className="lp-wrap lp-insight">
            <div className="lp-insight-visual"><WealthVisual /></div>
            <div className="lp-insight-copy">
              <span className="lp-eyebrow">Wealth analytics</span>
              <h2>Know exactly where you stand — <span className="lp-grad">every day.</span></h2>
              <p>Most money apps show you transactions. FinHabit shows you the trajectory. Every number is calculated live from what you actually record.</p>
              <ul className="lp-checklist">
                <li><span><Icon name="check" size={15} /></span>Net worth computed as assets minus liabilities, always</li>
                <li><span><Icon name="check" size={15} /></span>History built only from real, dated snapshots</li>
                <li><span><Icon name="check" size={15} /></span>Monthly income, expense and savings trends at a glance</li>
                <li><span><Icon name="check" size={15} /></span>Goal savings never inflate your net worth</li>
              </ul>
              <Link href={primaryHref} className="lp-text-link">Explore the dashboard <Icon name="arrow" size={17} /></Link>
            </div>
          </div>
        </section>

        <section className="lp-section" id="how-it-works">
          <div className="lp-wrap">
            <div className="lp-section-head">
              <span className="lp-eyebrow">How it works</span>
              <h2>From today's habits to <span className="lp-grad">tomorrow's net worth.</span></h2>
              <p>Three simple steps. No financial background required.</p>
            </div>
            <div className="lp-steps">
              {STEPS.map((s) => (
                <article className="lp-step" key={s.n}>
                  <div className="lp-step-top"><span className="lp-step-icon"><Icon name={s.icon} size={24} /></span><span className="lp-step-num">{s.n}</span></div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-quote-section">
          <div className="lp-wrap">
            <figure className="lp-quote">
              <span className="lp-quote-mark">“</span>
              <blockquote>I used to track money in three different apps. Now my habits, budget and net worth live in one place — and my emergency fund is already 40% funded.</blockquote>
              <figcaption><span className="lp-avatar">AS</span><span><b>Aarav S.</b><small>Student &amp; demo user</small></span></figcaption>
            </figure>
            <p className="lp-quote-note">Illustrative example based on the included demo data.</p>
          </div>
        </section>

        <section className="lp-section" id="faq">
          <div className="lp-wrap lp-faq-wrap">
            <div className="lp-faq-head">
              <span className="lp-eyebrow">Good to know</span>
              <h2>Frequently asked <span className="lp-grad">questions.</span></h2>
              <p>Everything you need before you get started.</p>
            </div>
            <div className="lp-faq-list">
              {FAQS.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}<span>+</span></summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-cta">
          <div className="lp-wrap lp-cta-inner">
            <span className="lp-cta-icon"><Icon name="spark" size={26} /></span>
            <h2>Your future self will thank you for starting today.</h2>
            <p>Set up your account, log your first transaction and take back control of your money — one small habit at a time.</p>
            <Link href={primaryHref} className="lp-btn lp-btn-lg lp-btn-light">{primaryLabel}<Icon name="arrow" size={18} /></Link>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer-grid">
            <div className="lp-footer-brand">
              <Link href="/" className="lp-brand"><span className="lp-brand-mark"><Icon name="spark" size={19} /></span><span>FinHabit<small>by Financial Habit Builder</small></span></Link>
              <p>A calm, practical way to track money, build habits and grow wealth. Built as an educational, self-hostable web app.</p>
            </div>
            <div className="lp-footer-col"><h4>Product</h4><a href="#features">Features</a><a href="#insights">Insights</a><a href="#how-it-works">How it works</a><a href="#faq">FAQ</a></div>
            <div className="lp-footer-col"><h4>Account</h4><Link href="/login">Log in</Link><Link href="/register">Create account</Link><Link href="/dashboard">Dashboard</Link><Link href="/feedback">Feedback</Link></div>
            <div className="lp-footer-col"><h4>Built with</h4><span>Next.js 14</span><span>React 18</span><span>PostgreSQL</span><span>Recharts</span></div>
          </div>
          <div className="lp-footer-bottom"><span>© {new Date().getFullYear()} FinHabit · Financial Habit Builder &amp; Wealth Growth Tracker</span><span>Educational tool — not financial advice.</span></div>
        </div>
      </footer>
    </div>
  );
}
