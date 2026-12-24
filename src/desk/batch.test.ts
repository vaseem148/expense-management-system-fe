import type { Schema } from '@/api/types';

import { canBePaid, claimsOf, dayInDubai, sumOf } from './batch';

const aed = (amount: number) => ({ amount, currency: 'AED' });
const person = (
  id: string,
  claims: [string, number][],
  deducted = 0,
  problem: string | null = null,
) =>
  ({
    person: { id },
    claims: claims.map(([claim, payable]) => ({ claim: { id: claim }, payable: aed(payable) })),
    deducted: aed(deducted),
    problem,
  }) as unknown as Schema<'Payable'>;

const people = [
  person('daniel', [['a', 574_000]]),
  person(
    'priya',
    [
      ['b', 124_000],
      ['c', 5_000],
    ],
    8_400,
  ),
  person('rania', [['d', 90_000]], 0, 'iban_missing'),
];

it('adds up what the chosen claims come to, with what is kept back per person', () => {
  expect(sumOf(people, new Set(claimsOf(people)))).toEqual({
    claims: 3,
    persons: 2,
    net: 574_000 + 129_000 - 8_400,
  });
  expect(sumOf(people, new Set(['b']))).toEqual({ claims: 1, persons: 1, net: 115_600 });
  // Never more is kept back than the person gets.
  expect(sumOf(people, new Set(['c']))).toEqual({ claims: 1, persons: 1, net: 0 });
  expect(sumOf(people, new Set())).toEqual({ claims: 0, persons: 0, net: 0 });
});

it('leaves out who cannot be paid', () => {
  expect(canBePaid(people).map((one) => one.person.id)).toEqual(['daniel', 'priya']);
  expect(sumOf(people, new Set(['d']))).toEqual({ claims: 0, persons: 0, net: 0 });
});

it('knows the day in Dubai', () => {
  expect(dayInDubai('2026-12-24T19:59:59Z')).toBe('2026-12-24');
  expect(dayInDubai('2026-12-24T20:00:00Z')).toBe('2026-12-25');
});
