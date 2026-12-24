import type { Schema } from '@/api/types';

import { grades, groupsOf, limitsFrom, limitTable, withLimit } from './limits';

type Limit = Schema<'CategoryLimit'>;
const limit = (
  categoryId: string,
  grade: Limit['grade'],
  amount: number,
  per: Limit['per'] = 'night',
): Limit => ({
  categoryId,
  grade,
  per,
  limit: { amount, currency: 'AED' },
});
const limits = [
  limit('meal', null, 12_000, 'person'),
  limit('hotel', null, 80_000),
  limit('hotel', 'principal', 110_000),
  limit('hotel', 'partner', 160_000),
];
const amounts = (given: readonly Limit[], categoryId: string) =>
  limitTable(given, ['hotel', 'meal'])
    .find((one) => one.categoryId === categoryId)!
    .cells.map((cell) => cell.amount);

it('fills in the limit for everybody where a grade has none of its own', () => {
  const table = limitTable(limits, ['hotel', 'meal']);
  expect(table.map((one) => [one.categoryId, one.per, one.same])).toEqual([
    ['hotel', 'night', false],
    ['meal', 'person', true],
  ]);
  expect(amounts(limits, 'hotel')).toEqual([80_000, 80_000, 110_000, 160_000]);
  expect(table[0]!.cells.map((cell) => cell.own)).toEqual([false, false, true, true]);
  expect(
    limitTable([limit('taxi', 'partner', 5)], [])[0]!.cells.map((cell) => cell.amount),
  ).toEqual([null, null, null, 5]);
});

it('changes one cell and nothing else', () => {
  for (const [at, grade] of grades.entries()) {
    const next = withLimit(limits, { categoryId: 'hotel', grade, per: 'night' }, 99_900);
    const expected = [80_000, 80_000, 110_000, 160_000];
    expected[at] = 99_900;
    expect(amounts(next, 'hotel')).toEqual(expected);
    expect(amounts(next, 'meal')).toEqual(amounts(limits, 'meal'));
  }
});

it('never has two limits for the same grade, and drops one that says the same as everybody', () => {
  const next = withLimit(limits, { categoryId: 'hotel', grade: 'partner', per: 'night' }, 80_000);
  expect(next).toHaveLength(3);
  expect(amounts(next, 'hotel')).toEqual([80_000, 80_000, 110_000, 80_000]);
  const twice = withLimit(
    withLimit(limits, { categoryId: 'hotel', grade: 'associate', per: 'night' }, 1),
    { categoryId: 'hotel', grade: 'associate', per: 'night' },
    2,
  );
  expect(
    twice.filter((one) => one.categoryId === 'hotel' && one.grade === 'associate'),
  ).toHaveLength(1);
});

it('can give everybody the same limit', () => {
  const next = withLimit(limits, { categoryId: 'hotel', grade: 'all', per: 'night' }, 70_000);
  expect(amounts(next, 'hotel')).toEqual([70_000, 70_000, 70_000, 70_000]);
  expect(next.filter((one) => one.categoryId === 'hotel')).toHaveLength(1);
});

it('puts grades with the same limit together', () => {
  const [hotel, meal] = limitTable(limits, ['hotel', 'meal']);
  expect(groupsOf(hotel!)).toEqual([
    { grades: ['associate', 'consultant'], amount: 80_000 },
    { grades: ['principal'], amount: 110_000 },
    { grades: ['partner'], amount: 160_000 },
  ]);
  expect(groupsOf(meal!)).toEqual([{ grades: [...grades], amount: 12_000 }]);
});

it('writes what most grades share once, and shows exactly what was typed', () => {
  const typed = (
    associate: number | null,
    consultant: number | null,
    principal: number | null,
    partner: number | null,
  ) => ({ associate, consultant, principal, partner });
  for (const [given, count] of [
    [typed(5, 5, 5, 5), 1],
    [typed(1, 2, 2, 3), 3],
    [typed(1, 2, 3, 4), 4],
    [typed(null, null, null, null), 0],
    [typed(null, 7, 7, 7), 3],
  ] as const) {
    const made = limitsFrom('hotel', 'night', given);
    expect(made).toHaveLength(count);
    expect(
      limitTable(made, [])[0]?.cells.map((cell) => cell.amount) ?? grades.map(() => null),
    ).toEqual(grades.map((grade) => given[grade]));
  }
});
