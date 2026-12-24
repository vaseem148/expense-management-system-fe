import { useMemo } from 'react';

import type { Schema } from '@/api/types';
import { useGet } from '@/api/useApi';
import { toDo } from '@/desk/pairing';
import { afterPins, pinnedReceipts, stillPossible, usePins } from '@/desk/pins';

export type Filter = { cardId: string | null; month: string | null; search: string };
export const noFilter: Filter = { cardId: null, month: null, search: '' };

export type Transaction = Schema<'Transaction'>;

const lastDay = (month: string) => {
  const [year, at] = month.split('-').map(Number) as [number, number];
  return `${month}-${new Date(Date.UTC(year, at, 0)).getUTCDate()}`;
};

/** What the filter means for the server. */
const queryOf = ({ cardId, month, search }: Filter) => ({
  ...(cardId ? { cardId } : null),
  ...(month ? { from: `${month}-01`, to: lastDay(month) } : null),
  ...(search.trim() ? { q: search.trim() } : null),
});

/** Payments that still miss their receipt, as they are after what was decided here a moment ago. */
export function useOpenPayments(everybody: boolean, filter: Filter) {
  const scope = everybody ? ('company' as const) : ('mine' as const);
  const list = useGet(
    '/cards/transactions',
    { query: { scope, state: 'open', limit: 100, ...queryOf(filter) } },
    { live: 10_000, keep: true },
  );
  const made = usePins((all) => all.made);
  const items = list.data?.items;
  const work = useMemo(() => toDo(afterPins(items ?? [], made)), [items, made]);
  return { list, ...work };
}

/** Receipts of a company card for which no payment is known yet. */
export function useLooseReceipts(filter: Filter, holderId: string | null) {
  const { month, search } = filter;
  const list = useGet(
    '/expenses',
    {
      query: {
        scope: 'company',
        paired: false,
        limit: 100,
        ...queryOf({ cardId: null, month, search }),
      },
    },
    { live: 10_000, keep: true },
  );
  const made = usePins((all) => all.made);
  const items = list.data?.items;
  const receipts = useMemo(() => {
    const pinned = pinnedReceipts(made);
    return (items ?? []).filter(
      (one) => !pinned.has(one.id) && (holderId === null || one.owner.id === holderId),
    );
  }, [items, made, holderId]);
  return { list, receipts };
}

/** One payment with the receipts that can still belong to it. */
export function usePayment(id: string | null) {
  const answer = useGet('/cards/transactions/{id}', { path: { id: id ?? '' } }, { when: !!id });
  const made = usePins((all) => all.made);
  const detail = answer.data;
  const candidates = useMemo(
    () => detail && stillPossible(detail.candidates, detail.transaction, made),
    [detail, made],
  );
  return { answer, detail, candidates };
}

export const settledAtOnce = 50;

export function useSettled(everybody: boolean, filter: Filter, page: number) {
  const scope = everybody ? ('company' as const) : ('mine' as const);
  return useGet(
    '/cards/transactions',
    { query: { scope, state: 'matched', page, limit: settledAtOnce, ...queryOf(filter) } },
    { keep: true },
  );
}
