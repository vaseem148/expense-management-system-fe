import type { Schema } from '@/api/types';

type Budget = Schema<'Budget'>;

const danger = { over: 3, tight: 2, fine: 1, no_budget: 0 } as const;

/** The departments that need a look stand first, then by how much of the budget is used. */
export const byDanger = (budgets: readonly Budget[]): Budget[] =>
  [...budgets].sort(
    (a, b) =>
      danger[b.outlook] - danger[a.outlook] || (b.usedPercent ?? -1) - (a.usedPercent ?? -1),
  );

export type Warning =
  /** Spent and submitted are above the budget already. */
  | { kind: 'passed'; by: number }
  /** The likely end of the month is above it. */
  | { kind: 'will_pass'; by: number }
  /** Only the high end of the range is above it. */
  | { kind: 'may_pass'; by: number };

/** What the marker below a department says, or null when all is well. */
export function warningOf(budget: Budget): Warning | null {
  if (budget.budget === null || budget.left === null) return null;
  const limit = budget.budget.amount;
  if (budget.left.amount < 0) return { kind: 'passed', by: -budget.left.amount };
  if (budget.forecast === null || budget.outlook === 'fine') return null;
  if (budget.forecast.likely.amount > limit)
    return { kind: 'will_pass', by: budget.forecast.likely.amount - limit };
  if (budget.forecast.high.amount > limit)
    return { kind: 'may_pass', by: budget.forecast.high.amount - limit };
  return null;
}

/** "2026-12" and -1 -> "2026-11". */
export function addMonths(month: string, count: number): string {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

/** A year back, three months ahead: budgets are set before their month begins. */
export function monthsAround(month: string, today: string) {
  const now = today.slice(0, 7);
  const before = addMonths(month, -1);
  const after = addMonths(month, 1);
  return {
    before: before >= addMonths(now, -12) ? before : null,
    after: after <= addMonths(now, 3) ? after : null,
  };
}

export const lastDayOf = (month: string): string => {
  const [year, at] = month.split('-').map(Number) as [number, number];
  return `${month}-${String(new Date(Date.UTC(year, at, 0)).getUTCDate()).padStart(2, '0')}`;
};
