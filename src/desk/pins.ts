import type { Schema } from '@/api/types';
import { write } from '@/api/useApi';
import { t } from '@/i18n/texts';

import { madeFor, resting } from './resting';

type Transaction = Schema<'Transaction'>;
type Suggestion = Schema<'Suggestion'>;

/** Two decisions about a card payment and a receipt that the server cannot take back: once refused, a pair is never suggested again. */
export type Pin = {
  action: 'match' | 'refuse';
  payment: Pick<Transaction, 'id' | 'version' | 'merchant'>;
  expenseId: string;
};

const store = resting<Pin>({
  marks: (pin) => [pin.payment],
  async send({ action, payment, expenseId }, key) {
    const body = { action, expenseId, note: '', version: payment.version };
    const path = { id: payment.id };
    await write('post', '/cards/transactions/{id}/actions', { path, body }, key, {
      keepalive: true,
    });
    return null;
  },
  whyNot: async (pin, problem) => `${t.quote(pin.payment.merchant)}: ${t.problem(problem)}`,
});

export const usePins = store.use;
export const pin = store.add;
export const undoPin = store.undo;
export const sendPins = store.flush;
export const listenToPins = store.listen;

type Pins = ReturnType<typeof usePins.getState>['made'];

/** The open payments as they are after what was decided here: pinned ones are gone, refused suggestions too. */
export function afterPins(payments: readonly Transaction[], made: Pins): Transaction[] {
  return payments.flatMap((payment) => {
    const its = madeFor(made, payment);
    if (!its) return [payment];
    if (its.job.action === 'match') return [];
    return [
      payment.suggestion?.expense.id === its.job.expenseId
        ? { ...payment, suggestion: null }
        : payment,
    ];
  });
}

/** Candidates without the one that was refused a moment ago: the server names it until the decision has gone out. */
export function stillPossible(
  candidates: readonly Suggestion[],
  payment: Pick<Transaction, 'id' | 'version'>,
  made: Pins,
): Suggestion[] {
  const its = madeFor(made, payment);
  const pinned = pinnedReceipts(made);
  return candidates.filter(
    ({ expense }) =>
      !pinned.has(expense.id) &&
      !(its?.job.action === 'refuse' && its.job.expenseId === expense.id),
  );
}

/** Receipts that were just pinned to a payment. */
export const pinnedReceipts = (made: Pins): ReadonlySet<string> =>
  new Set(
    [...made.values()].filter((one) => one.job.action === 'match').map((one) => one.job.expenseId),
  );
