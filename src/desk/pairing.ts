import type { Schema } from '@/api/types';

type Transaction = Schema<'Transaction'>;
type Suggestion = Schema<'Suggestion'>;

export type Side = 'payments' | 'receipts';

/** What is chosen in the two columns of the matching page. `side` has the keyboard. */
export type Chosen = { side: Side; payment: string | null; receipt: string | null };

export type Columns = { payments: readonly string[]; receipts: readonly string[] };

export type Move = 'up' | 'down' | 'other' | 'clear';

/** One key of the arrows. Choosing on one side never loses what is chosen on the other. */
export function move(at: Chosen, columns: Columns, key: Move): Chosen {
  if (key === 'clear') return { ...at, payment: null, receipt: null };
  if (key === 'other') {
    const side: Side = at.side === 'payments' ? 'receipts' : 'payments';
    return choose({ ...at, side }, side, chosenOf({ ...at, side }) ?? columns[side][0] ?? null);
  }
  const list = columns[at.side];
  const now = chosenOf(at);
  const here = now === null ? -1 : list.indexOf(now);
  const next =
    here < 0 ? 0 : Math.min(Math.max(here + (key === 'down' ? 1 : -1), 0), list.length - 1);
  return choose(at, at.side, list[next] ?? null);
}

const chosenOf = (at: Chosen) => (at.side === 'payments' ? at.payment : at.receipt);

export const choose = (at: Chosen, side: Side, id: string | null): Chosen =>
  side === 'payments' ? { ...at, side, payment: id } : { ...at, side, receipt: id };

/** After a pair was pinned or refused the lists are shorter: what is gone is not chosen any more. */
export function stillThere(at: Chosen, columns: Columns): Chosen {
  const payment = at.payment !== null && columns.payments.includes(at.payment) ? at.payment : null;
  const receipt = at.receipt !== null && columns.receipts.includes(at.receipt) ? at.receipt : null;
  return payment === at.payment && receipt === at.receipt ? at : { ...at, payment, receipt };
}

/** How well the receipts fit to the chosen payment: id of the receipt -> score. */
export const scoresOf = (candidates: readonly Suggestion[]): Map<string, number> =>
  new Map(candidates.map((one) => [one.expense.id, one.score]));

/** The payments for which this receipt is the best candidate, the surest first. */
export function paymentsFor(
  receipt: string,
  transactions: readonly Transaction[],
): Map<string, number> {
  return new Map(
    transactions
      .filter((one) => one.state === 'open' && one.suggestion?.expense.id === receipt)
      .sort((a, b) => b.suggestion!.score - a.suggestion!.score)
      .map((one) => [one.id, one.suggestion!.score]),
  );
}

/** Best partners on top, the others keep their order. */
export function bestFirst<T>(
  items: readonly T[],
  idOf: (item: T) => string,
  scores: ReadonlyMap<string, number>,
): T[] {
  const score = (item: T) => scores.get(idOf(item)) ?? -1;
  return [...items].sort((a, b) => score(b) - score(a));
}

/**
 * The payments of the page "To do": with a suggestion, and those for which nothing was found, the oldest first. What a visitor of the
 * demo can work on comes before the payments of the shared company, which can only be looked at.
 */
export function toDo(transactions: readonly Transaction[]) {
  const open = transactions
    .filter((one) => one.state === 'open')
    .sort(
      (a, b) =>
        Number(a.demoShared) - Number(b.demoShared) || a.happenedOn.localeCompare(b.happenedOn),
    );
  return {
    suggested: open.filter((one) => one.suggestion !== null),
    alone: open.filter((one) => one.suggestion === null),
  };
}
