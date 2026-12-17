import type { Period, Transaction } from './types';

export const pkr = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  maximumFractionDigits: 0,
});

export function formatPKR(value: number): string {
  return pkr.format(Math.round(value));
}

/** Local YYYY-MM-DD (avoids UTC shifting the day). */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export interface DateRange {
  start: Date;
  end: Date; // inclusive
  label: string;
}

const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dayShortFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });

export function rangeFor(period: Period, anchor: Date): DateRange {
  const a = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  if (period === 'daily') {
    const today = toISODate(new Date());
    const label = toISODate(a) === today ? `Today · ${dayFmt.format(a)}` : dayFmt.format(a);
    return { start: a, end: a, label };
  }
  if (period === 'weekly') {
    // Week starts on Monday.
    const offset = (a.getDay() + 6) % 7;
    const start = addDays(a, -offset);
    const end = addDays(start, 6);
    return { start, end, label: `${dayShortFmt.format(start)} – ${dayFmt.format(end)}` };
  }
  if (period === 'monthly') {
    const start = new Date(a.getFullYear(), a.getMonth(), 1);
    const end = new Date(a.getFullYear(), a.getMonth() + 1, 0);
    return { start, end, label: monthFmt.format(a) };
  }
  const start = new Date(a.getFullYear(), 0, 1);
  const end = new Date(a.getFullYear(), 11, 31);
  return { start, end, label: `Year ${a.getFullYear()}` };
}

export function shiftAnchor(period: Period, anchor: Date, direction: 1 | -1): Date {
  const next = new Date(anchor);
  if (period === 'daily') next.setDate(next.getDate() + direction);
  else if (period === 'weekly') next.setDate(next.getDate() + direction * 7);
  else if (period === 'monthly') next.setMonth(next.getMonth() + direction);
  else next.setFullYear(next.getFullYear() + direction);
  return next;
}

export function inRange(tx: Transaction, range: DateRange): boolean {
  const date = tx.transaction_date;
  return date >= toISODate(range.start) && date <= toISODate(range.end);
}

export interface Totals {
  income: number;
  expenses: number;
  balance: number;
  savingsRate: number; // percent, 0 when no income
}

export function totalsFor(transactions: Transaction[]): Totals {
  let income = 0;
  let expenses = 0;
  for (const tx of transactions) {
    if (tx.type === 'income') income += Number(tx.amount);
    else expenses += Number(tx.amount);
  }
  return {
    income,
    expenses,
    balance: income - expenses,
    savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
  };
}

export interface Bucket {
  label: string;
  income: number;
  expenses: number;
}

/** Buckets for the trend graphs, depending on the selected period. */
export function bucketsFor(period: Period, range: DateRange, transactions: Transaction[]): Bucket[] {
  const buckets: Bucket[] = [];
  const push = (label: string, start: Date, end: Date) => {
    const slice = transactions.filter((tx) => inRange(tx, { start, end, label }));
    const t = totalsFor(slice);
    buckets.push({ label, income: t.income, expenses: t.expenses });
  };

  if (period === 'daily') {
    // Last 7 days ending on the selected day.
    for (let i = 6; i >= 0; i -= 1) {
      const day = addDays(range.start, -i);
      push(day.toLocaleDateString('en-GB', { weekday: 'short' }), day, day);
    }
  } else if (period === 'weekly') {
    for (let i = 0; i < 7; i += 1) {
      const day = addDays(range.start, i);
      push(day.toLocaleDateString('en-GB', { weekday: 'short' }), day, day);
    }
  } else if (period === 'monthly') {
    const daysInMonth = range.end.getDate();
    for (let startDay = 1; startDay <= daysInMonth; startDay += 7) {
      const start = new Date(range.start.getFullYear(), range.start.getMonth(), startDay);
      const end = new Date(range.start.getFullYear(), range.start.getMonth(), Math.min(startDay + 6, daysInMonth));
      push(`${startDay}–${end.getDate()}`, start, end);
    }
  } else {
    for (let month = 0; month < 12; month += 1) {
      const start = new Date(range.start.getFullYear(), month, 1);
      const end = new Date(range.start.getFullYear(), month + 1, 0);
      push(start.toLocaleDateString('en-GB', { month: 'short' }), start, end);
    }
  }
  return buckets;
}

export function categoryBreakdown(transactions: Transaction[]): { category: string; amount: number }[] {
  const map = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    map.set(tx.category, (map.get(tx.category) ?? 0) + Number(tx.amount));
  }
  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function downloadCSV(transactions: Transaction[], filename: string): void {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const rows = [
    ['Date', 'Type', 'Title', 'Category', 'Amount (PKR)', 'Note'].join(','),
    ...transactions.map((tx) =>
      [
        tx.transaction_date,
        tx.type,
        escape(tx.title),
        escape(tx.category),
        String(tx.amount),
        escape(tx.note ?? ''),
      ].join(','),
    ),
  ];
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
