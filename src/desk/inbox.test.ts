import {
  comesNext,
  daysOf,
  firstOf,
  managerWhoApproved,
  monthOf,
  shareOf,
  sortInbox,
  step,
  whoWasQuicker,
} from './inbox';
import type { Claim, Schema } from '@/api/types';

type Approval = Schema<'Approval'>;
type Budget = Schema<'Budget'>;

const approval = (id: string, submittedAt: string, clean: boolean) =>
  ({ claim: { id, submittedAt, createdAt: submittedAt }, clean }) as Approval;

const items = [
  approval('late-clean', '2026-12-23T10:00:00Z', true),
  approval('odd-new', '2026-12-24T06:00:00Z', false),
  approval('odd-old', '2026-12-20T06:00:00Z', false),
  approval('early-clean', '2026-12-21T10:00:00Z', true),
];

it('puts the clean claims first and the longest waiting before the others', () => {
  const inbox = sortInbox(items);
  expect(inbox.order).toEqual(['early-clean', 'late-clean', 'odd-old', 'odd-new']);
  expect(firstOf(inbox)).toBe('odd-old');
});

it('no longer shows what was decided here, although the server still lists it', () => {
  const inbox = sortInbox(items, new Set(['odd-old', 'early-clean']));
  expect(inbox.order).toEqual(['late-clean', 'odd-new']);
  expect(firstOf(sortInbox(items, new Set(['odd-old', 'odd-new'])))).toBe('early-clean');
  expect(firstOf(sortInbox([]))).toBeNull();
});

it('walks with J and K and stays at the ends', () => {
  const order = ['a', 'b', 'c'];
  expect(step(order, 'a', 1)).toBe('b');
  expect(step(order, 'c', 1)).toBe('c');
  expect(step(order, 'a', -1)).toBe('a');
  expect(step(order, 'gone', 1)).toBe('a');
  expect(step([], null, 1)).toBeNull();
});

it('goes on with the next claim after a decision, at the end with the first that is left', () => {
  expect(comesNext(['a', 'b', 'c'], 'b')).toBe('c');
  expect(comesNext(['a', 'b', 'c'], 'c')).toBe('a');
  expect(comesNext(['a'], 'a')).toBeNull();
});

const expense = (spentOn: string, amount: number, paidWith = 'own_money') => ({
  spentOn,
  amountAed: { amount, currency: 'AED' },
  paidWith,
});

it('shows the budget of the month that the claim weighs on most', () => {
  const claim = {
    expenses: [
      expense('2026-11-30', 90000),
      expense('2026-12-01', 50000),
      expense('2026-12-02', 45000),
    ],
  } as unknown as Claim;
  expect(monthOf(claim)).toBe('2026-12');
  expect(daysOf(claim.expenses)).toEqual(['2026-11-30', '2026-12-02']);
  expect(monthOf({ expenses: [] })).toBeNull();
  expect(daysOf([])).toBeNull();
});

it('counts of the claim only own money of this month, never more than is submitted', () => {
  const claim = {
    expenses: [
      expense('2026-11-30', 90000),
      expense('2026-12-01', 50000),
      expense('2026-12-02', 45000, 'company_card'),
    ],
  } as unknown as Claim;
  const budget = (committed: number) =>
    ({ month: '2026-12', committed: { amount: committed, currency: 'AED' } }) as Budget;
  expect(shareOf(claim, budget(70000))).toEqual({ mine: 50000, others: 20000 });
  expect(shareOf(claim, budget(30000))).toEqual({ mine: 30000, others: 0 });
});

const history = (...entries: [string, string][]) =>
  ({
    history: entries.map(([kind, id], at) => ({ id: String(at), kind, by: { id } })),
  }) as unknown as Claim;

it('says who was quicker, but not about the own decision', () => {
  expect(
    whoWasQuicker(history(['submitted', 'priya'], ['manager_approved', 'sara']), 'omar')?.by?.id,
  ).toBe('sara');
  expect(
    whoWasQuicker(
      history(['submitted', 'priya'], ['withdrawn', 'priya'], ['commented', 'priya']),
      'omar',
    )?.kind,
  ).toBe('withdrawn');
  expect(
    whoWasQuicker(history(['submitted', 'priya'], ['manager_approved', 'omar']), 'omar'),
  ).toBeNull();
  expect(whoWasQuicker(history(['submitted', 'priya']), 'omar')).toBeNull();
});

it('knows the manager who said yes before finance, only since the last time it was handed in', () => {
  expect(
    managerWhoApproved(history(['submitted', 'p'], ['manager_approved', 'omar']))?.by?.id,
  ).toBe('omar');
  expect(
    managerWhoApproved(
      history(['manager_approved', 'omar'], ['changes_requested', 'f'], ['submitted', 'p']),
    ),
  ).toBeNull();
});
