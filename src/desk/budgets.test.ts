import type { Schema } from '@/api/types';

import { addMonths, byDanger, lastDayOf, monthsAround, warningOf } from './budgets';

const aed = (amount: number) => ({ amount, currency: 'AED' });
type Budget = Schema<'Budget'>;
const budget = (more: Partial<Budget>): Budget => ({
  departmentId: 'd',
  month: '2026-12',
  budget: aed(100_000),
  spent: aed(60_000),
  committed: aed(10_000),
  left: aed(30_000),
  usedPercent: 70,
  outlook: 'fine',
  forecast: {
    low: aed(80_000),
    likely: aed(90_000),
    high: aed(99_000),
    chance: 85,
    tested: 12,
    inside: 10,
  },
  version: 1,
  ...more,
});

it('shows the departments that need a look first', () => {
  const list = [
    budget({ departmentId: 'calm', usedPercent: 20 }),
    budget({
      departmentId: 'none',
      outlook: 'no_budget',
      budget: null,
      left: null,
      usedPercent: null,
    }),
    budget({ departmentId: 'busy', usedPercent: 85 }),
    budget({ departmentId: 'tight', outlook: 'tight', usedPercent: 40 }),
    budget({ departmentId: 'over', outlook: 'over', usedPercent: 30 }),
  ];
  expect(byDanger(list).map((one) => one.departmentId)).toEqual([
    'over',
    'tight',
    'busy',
    'calm',
    'none',
  ]);
});

it('says what is wrong, the certain before the likely', () => {
  const forecast = (likely: number, high: number) => ({
    ...budget({}).forecast!,
    likely: aed(likely),
    high: aed(high),
  });
  expect(warningOf(budget({}))).toBeNull();
  expect(
    warningOf(budget({ outlook: 'over', left: aed(-2_500), forecast: forecast(120_000, 130_000) })),
  ).toEqual({ kind: 'passed', by: 2_500 });
  expect(warningOf(budget({ outlook: 'over', forecast: forecast(101_900, 130_000) }))).toEqual({
    kind: 'will_pass',
    by: 1_900,
  });
  expect(warningOf(budget({ outlook: 'tight', forecast: forecast(95_000, 104_000) }))).toEqual({
    kind: 'may_pass',
    by: 4_000,
  });
  expect(warningOf(budget({ outlook: 'no_budget', budget: null, left: null }))).toBeNull();
  // A month that has ended has no forecast, but it can have passed its budget.
  expect(warningOf(budget({ outlook: 'over', forecast: null, left: aed(-1) }))).toEqual({
    kind: 'passed',
    by: 1,
  });
  expect(warningOf(budget({ outlook: 'over', forecast: null, left: aed(0) }))).toBeNull();
});

it('steps through the months, also over the year, within what can be shown', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01');
  expect(addMonths('2026-01', -1)).toBe('2025-12');
  expect(monthsAround('2026-12', '2026-12-24')).toEqual({ before: '2026-11', after: '2027-01' });
  expect(monthsAround('2025-12', '2026-12-24')).toEqual({ before: null, after: '2026-01' });
  expect(monthsAround('2027-03', '2026-12-24')).toEqual({ before: '2027-02', after: null });
  expect([lastDayOf('2026-12'), lastDayOf('2028-02'), lastDayOf('2027-02')]).toEqual([
    '2026-12-31',
    '2028-02-29',
    '2027-02-28',
  ]);
});
