'use client';
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';

export const CHART_COLORS = ['#2563EB', '#16A34A', '#F59E0B', '#DC2626', '#7C3AED', '#0891B2', '#DB2777', '#65A30D', '#475569', '#EA580C'];

const moneyTooltip = (format) => (format ? (value) => format(value) : undefined);

export function IncomeExpenseChart({ data, format }) {
  if (!data?.length) return <div className="empty">No transactions yet — add income or expenses to see this chart.</div>;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
        <XAxis dataKey="month" fontSize={12} />
        <YAxis fontSize={12} />
        <Tooltip formatter={moneyTooltip(format)} />
        <Legend />
        <Bar dataKey="income" name="Income" fill="#16A34A" radius={[4, 4, 0, 0]} />
        <Bar dataKey="expenses" name="Expenses" fill="#DC2626" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryPie({ data, dataKey = 'value', nameKey = 'category', format }) {
  if (!data?.length) return <div className="empty">Nothing to show yet.</div>;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={data} dataKey={dataKey} nameKey={nameKey} innerRadius={55} outerRadius={95} paddingAngle={2}>
          {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={moneyTooltip(format)} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function NetWorthChart({ data, format }) {
  if (!data?.length) return <div className="empty">No wealth snapshots yet — take a snapshot on the Wealth page to start your growth history.</div>;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
        <XAxis dataKey="date" fontSize={12} />
        <YAxis fontSize={12} />
        <Tooltip formatter={moneyTooltip(format)} />
        <Legend />
        <Line type="monotone" dataKey="netWorth" name="Net Worth" stroke="#2563EB" strokeWidth={2.5} />
        <Line type="monotone" dataKey="totalAssets" name="Assets" stroke="#16A34A" strokeWidth={1.5} />
        <Line type="monotone" dataKey="totalLiabilities" name="Liabilities" stroke="#DC2626" strokeWidth={1.5} />
      </LineChart>
    </ResponsiveContainer>
  );
}
