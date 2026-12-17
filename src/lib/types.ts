export type AccountType = 'student' | 'job';
export type Role = 'user' | 'admin';
export type TransactionType = 'income' | 'expense';
export type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type Page = 'overview' | 'transactions' | 'analytics' | 'settings' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  account_type: AccountType;
  monthly_limit: number;
  role: Role;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  title: string;
  category: string;
  amount: number;
  transaction_date: string; // YYYY-MM-DD
  note: string | null;
  created_at: string;
  updated_at: string;
}

export const STUDENT_EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'University Fees',
  'Books & Stationery',
  'Hostel / Rent',
  'Mobile & Internet',
  'Shopping',
  'Entertainment',
  'Health',
  'Other',
];

export const JOB_EXPENSE_CATEGORIES = [
  'Food',
  'Transport / Fuel',
  'Rent',
  'Bills & Utilities',
  'Groceries',
  'Mobile & Internet',
  'Shopping',
  'Family',
  'Health',
  'Entertainment',
  'Other',
];

export const STUDENT_INCOME_CATEGORIES = ['Pocket Money', 'Part-time Work', 'Scholarship', 'Gift', 'Other'];
export const JOB_INCOME_CATEGORIES = ['Salary', 'Freelance', 'Bonus', 'Business', 'Gift', 'Other'];

export function categoriesFor(accountType: AccountType, type: TransactionType): string[] {
  if (type === 'income') {
    return accountType === 'student' ? STUDENT_INCOME_CATEGORIES : JOB_INCOME_CATEGORIES;
  }
  return accountType === 'student' ? STUDENT_EXPENSE_CATEGORIES : JOB_EXPENSE_CATEGORIES;
}
