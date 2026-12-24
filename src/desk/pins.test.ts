import type { Schema } from '@/api/types';

import { afterPins, pin, pinnedReceipts, stillPossible, undoPin, usePins } from './pins';

jest.mock('@/api/client', () => ({}));

const payment = (id: string, version = 1, expense: string | null = null) =>
  ({
    id,
    version,
    merchant: id,
    suggestion: expense ? { expense: { id: expense } } : null,
  }) as unknown as Schema<'Transaction'>;

beforeEach(() => {
  jest.useFakeTimers();
  usePins.setState({ made: new Map(), stuck: 0 });
});
afterEach(() => jest.useRealTimers());

const shown = (payments: Schema<'Transaction'>[]) =>
  afterPins(payments, usePins.getState().made).map(
    (one) => `${one.id} ${one.suggestion?.expense.id ?? '-'}`,
  );

test('a pinned payment and its receipt leave both lists, and "Undo" brings them back', () => {
  const hotel = payment('hotel', 1, 'r1');
  const taxi = payment('taxi', 1, 'r2');
  const key = pin({ action: 'match', payment: hotel, expenseId: 'r1' });
  expect(shown([hotel, taxi])).toEqual(['taxi r2']);
  expect([...pinnedReceipts(usePins.getState().made)]).toEqual(['r1']);
  expect(undoPin(key)).toBe(true);
  expect(shown([hotel, taxi])).toEqual(['hotel r1', 'taxi r2']);
});

test('a receipt that was refused or pinned here is no candidate any more, although the server still names it', () => {
  const candidates = ['r1', 'r2', 'r3'].map(
    (id) => ({ expense: { id } }) as unknown as Schema<'Suggestion'>,
  );
  const hotel = payment('hotel', 1, 'r1');
  const left = (one: Schema<'Transaction'>) =>
    stillPossible(candidates, one, usePins.getState().made).map(({ expense }) => expense.id);
  pin({ action: 'refuse', payment: hotel, expenseId: 'r1' });
  expect(left(hotel)).toEqual(['r2', 'r3']);
  // Refused for the hotel only.
  expect(left(payment('taxi', 1, null))).toEqual(['r1', 'r2', 'r3']);
  pin({ action: 'match', payment: payment('taxi', 1, null), expenseId: 'r2' });
  expect(left(payment('fuel', 1, null))).toEqual(['r1', 'r3']);
});

test('a refused suggestion is gone, the payment stays, and the next suggestion counts', () => {
  pin({ action: 'refuse', payment: payment('hotel', 1, 'r1'), expenseId: 'r1' });
  expect(shown([payment('hotel', 1, 'r1')])).toEqual(['hotel -']);
  // The server has it now and found another one.
  expect(shown([payment('hotel', 2, 'r7')])).toEqual(['hotel r7']);
});
