export type AccountType = 'student' | 'job';
export type Role = 'user' | 'admin';
export type TransactionType = 'income' | 'expense';
export type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type Page = 'overview' | 'transactions' | 'analytics' | 'savings' | 'loans' | 'settings' | 'admin';
export type LoanDirection = 'lent' | 'borrowed';
export type LoanStatus = 'pending' | 'settled';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  account_type: AccountType;
  monthly_limit: number;
  /** Pocket = opening_balance + income - expenses - total savings + pending udhaar taken. Udhaar given has zero pocket effect. */
  opening_balance?: number;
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

export interface Loan {
  id: string;
  user_id: string;
  direction: LoanDirection; // lent = I gave money, borrowed = I took money
  person_name: string;
  amount: number;
  loan_date: string; // YYYY-MM-DD
  note: string | null;
  status: LoanStatus;
  settled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Saving {
  id: string;
  user_id: string;
  amount: number;
  saving_date: string; // YYYY-MM-DD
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

/** Colour + icon for every category, Smart-Budget-style chips/badges.
 *  Expenso's own palette (forest/clay/amber family), no copied assets. */
export interface CategoryMeta { icon: string; color: string }
export const CATEGORY_META: Record<string, CategoryMeta> = {
  Food: { icon: '🍔', color: '#b4663f' },
  Groceries: { icon: '🛒', color: '#7a9b3a' },
  Transport: { icon: '🚌', color: '#2e7d9b' },
  'Transport / Fuel': { icon: '⛽', color: '#2e7d9b' },
  'University Fees': { icon: '🎓', color: '#5b5ea6' },
  'Books & Stationery': { icon: '📚', color: '#8a6d3b' },
  'Hostel / Rent': { icon: '🏠', color: '#a85751' },
  Rent: { icon: '🏠', color: '#a85751' },
  'Mobile & Internet': { icon: '📱', color: '#46685a' },
  Shopping: { icon: '🛍️', color: '#c2517d' },
  Entertainment: { icon: '🎬', color: '#7d5ba6' },
  Health: { icon: '💊', color: '#b3261e' },
  'Bills & Utilities': { icon: '💡', color: '#c99a3c' },
  Family: { icon: '👨‍👩‍👧', color: '#1d6a4f' },
  'Pocket Money': { icon: '👛', color: '#1d6a4f' },
  'Part-time Work': { icon: '🧑‍💻', color: '#2e7d9b' },
  Scholarship: { icon: '🏅', color: '#c99a3c' },
  Salary: { icon: '💼', color: '#1d6a4f' },
  Freelance: { icon: '🧑‍💻', color: '#2e7d9b' },
  Bonus: { icon: '🎁', color: '#c2517d' },
  Business: { icon: '🏪', color: '#5b5ea6' },
  Gift: { icon: '🎁', color: '#c2517d' },
  Other: { icon: '•', color: '#6b8f71' },
};
export function categoryMeta(category: string): CategoryMeta {
  return CATEGORY_META[category] ?? { icon: '•', color: '#6b8f71' };
}
