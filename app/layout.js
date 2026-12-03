import './globals.css';

export const metadata = {
  title: 'Financial Habit Builder & Wealth Growth Tracker',
  description: 'Track income, expenses, budgets, financial habits, savings goals and net worth growth.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
