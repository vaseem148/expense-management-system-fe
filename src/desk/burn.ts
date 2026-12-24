import type { Schema } from '@/api/types';

import { lastDayOf } from './budgets';

export type DayOfMonth = {
  day: string;
  spent?: number;
  low?: number;
  expected?: number;
  high?: number;
};

/**
 * The month as a line: what was spent up to every day, and from today on a band that opens to the expected end. The server knows only
 * the end of the band; between today and there it is drawn straight.
 */
export function burnOf(
  { budget, days }: Pick<Schema<'BudgetDetail'>, 'budget' | 'days'>,
  today: string,
): DayOfMonth[] {
  const last = Number(lastDayOf(budget.month).slice(8));
  const known = new Map(days.map((one) => [one.day, one.spent.amount]));
  const all = Array.from(
    { length: last },
    (_, at) => `${budget.month}-${String(at + 1).padStart(2, '0')}`,
  );
  const until = all.findLastIndex((day) => day <= today);
  let spent = 0;
  const month = all.map((day, at): DayOfMonth => {
    // A day without a payment is as high as the day before.
    spent = known.get(day) ?? spent;
    return at <= until ? { day, spent } : { day };
  });
  const { forecast } = budget;
  if (!forecast || until < 0 || until >= last - 1) return month;
  const now = month[until]!.spent!;
  return month.map((one, at) => {
    if (at < until) return one;
    const share = (at - until) / (last - 1 - until);
    const towards = (end: number) => Math.round(now + (Math.max(end, now) - now) * share);
    return {
      ...one,
      low: towards(forecast.low.amount),
      expected: towards(forecast.likely.amount),
      high: towards(forecast.high.amount),
    };
  });
}
