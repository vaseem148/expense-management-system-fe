import type { Schema } from '@/api/types';

import { burnOf } from './burn';

const aed = (amount: number) => ({ amount, currency: 'AED' });
const budget = (month: string, forecast: [number, number, number] | null) =>
  ({
    month,
    forecast: forecast && {
      low: aed(forecast[0]),
      likely: aed(forecast[1]),
      high: aed(forecast[2]),
    },
  }) as unknown as Schema<'Budget'>;
const days = (...sums: [string, number][]) =>
  sums.map(([day, spent]) => ({ day, spent: aed(spent), committed: aed(0) }));

it('keeps the height on days without a payment and opens the band from today to the end', () => {
  const month = burnOf(
    {
      budget: budget('2026-11', [900, 1200, 1500]),
      days: days(['2026-11-01', 100], ['2026-11-20', 600]),
    },
    '2026-11-25',
  );
  expect(month).toHaveLength(30);
  expect(month[10]).toEqual({ day: '2026-11-11', spent: 100 });
  expect(month[24]).toEqual({
    day: '2026-11-25',
    spent: 600,
    low: 600,
    expected: 600,
    high: 600,
  });
  expect(month[25]).toEqual({ day: '2026-11-26', low: 660, expected: 720, high: 780 });
  expect(month[29]).toEqual({ day: '2026-11-30', low: 900, expected: 1200, high: 1500 });
});

it('never lets the band fall below what is spent already', () => {
  const month = burnOf(
    { budget: budget('2026-11', [500, 700, 900]), days: days(['2026-11-01', 600]) },
    '2026-11-28',
  );
  expect(month[29]).toMatchObject({ low: 600, expected: 700 });
});

it('draws no band for a month that is over, and no line for one that has not begun', () => {
  const past = burnOf(
    { budget: budget('2026-10', [1, 2, 3]), days: days(['2026-10-31', 50]) },
    '2026-12-24',
  );
  expect(past.every((day) => day.spent !== undefined && day.low === undefined)).toBe(true);
  const ahead = burnOf({ budget: budget('2027-01', null), days: [] }, '2026-12-24');
  expect(ahead.every((day) => day.spent === undefined)).toBe(true);
});
