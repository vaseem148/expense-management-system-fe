import type { Expense, ExpenseUpdate } from '@/api/types';

/** An expense as it is sent back: all its fields, with what the person has changed. */
export const updateOf = (
  { version, ...expense }: Expense,
  more: Partial<Omit<ExpenseUpdate, 'version'>> = {},
): ExpenseUpdate => ({
  merchant: expense.merchant,
  spentOn: expense.spentOn,
  amount: expense.amount,
  categoryId: expense.categoryId,
  purpose: expense.purpose,
  paidWith: expense.paidWith,
  paidInCash: expense.paidInCash,
  units: expense.units,
  attendees: expense.attendees,
  invoice: expense.invoice,
  justification: expense.justification,
  receiptId: expense.receiptId,
  ...more,
  version,
});
