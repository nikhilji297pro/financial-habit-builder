export const INCOME_CATEGORIES = ['Salary', 'Freelancing', 'Business', 'Allowance', 'Scholarship', 'Interest', 'Other'];
export const EXPENSE_CATEGORIES = ['Food', 'Transportation', 'Rent', 'Education', 'Shopping', 'Entertainment', 'Healthcare', 'Utilities', 'Personal Care', 'Other'];
export const GOAL_CATEGORIES = ['Emergency Fund', 'Education', 'Vacation', 'New Laptop', 'Vehicle', 'House', 'Personal Savings', 'Other'];
export const ASSET_CATEGORIES = ['Cash', 'Bank Savings', 'Fixed Deposit', 'Gold', 'Property', 'Mutual Funds', 'Stocks', 'Other'];
export const LIABILITY_CATEGORIES = ['Education Loan', 'Personal Loan', 'Credit Card', 'Other'];
// Asset categories counted as "investments" on the dashboard / wealth page.
export const INVESTMENT_CATEGORIES = ['Fixed Deposit', 'Mutual Funds', 'Stocks', 'Gold'];
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
export const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };

export const SUGGESTED_HABITS = [
  { name: 'Save money every day', frequency: 'daily', description: 'Put aside a small amount daily.' },
  { name: 'Record daily expenses', frequency: 'daily', description: 'Log every expense before the day ends.' },
  { name: 'Avoid unnecessary purchases', frequency: 'daily', description: 'Skip one impulse buy today.' },
  { name: 'Review weekly spending', frequency: 'weekly', description: 'Look at this week’s spending once.' },
  { name: 'Review financial goals weekly', frequency: 'weekly', description: 'Check goal progress every week.' },
  { name: 'Follow a monthly budget', frequency: 'monthly', description: 'Stay within this month’s category budgets.' },
  { name: 'Save a fixed percentage of income', frequency: 'monthly', description: 'Save a set % of this month’s income.' },
  { name: 'Review monthly spending', frequency: 'monthly', description: 'Analyse the full month’s spending.' },
  { name: 'Update investment values monthly', frequency: 'monthly', description: 'Refresh asset / investment values.' },
  { name: 'Review net worth every month', frequency: 'monthly', description: 'Take a wealth snapshot and compare.' },
];
