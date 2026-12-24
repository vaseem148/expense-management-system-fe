import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useContext, useEffect, useMemo } from 'react';
import { create } from 'zustand';

import type { Problem } from '@/api/problem';
import type { ExpenseSummary, Schema } from '@/api/types';
import { read, ShownContext } from '@/api/useApi';

export const shows = ['all', 'loose', 'check', 'card', 'noReceipt'] as const;
export type Show = (typeof shows)[number];
export type Order = 'newest' | 'oldest' | 'highest';

/** What is searched and shown. It stays while one looks at an expense and comes back. */
export const useFilter = create<{ show: Show; q: string; order: Order }>(() => ({
  show: 'all',
  q: '',
  order: 'newest',
}));

export const fits: Record<Show, (expense: ExpenseSummary) => boolean> = {
  all: () => true,
  loose: ({ claim }) => claim === null,
  check: ({ findings }) => findings.stop + findings.warn > 0,
  card: ({ paidWith }) => paidWith === 'company_card',
  noReceipt: ({ receiptId }) => receiptId === null,
};

type Heap = { month: string; items: ExpenseSummary[]; total: number | null };

/** One heap for each month, as they come. The sum of the last one is only known when there are no older expenses to load. */
export function byMonth(items: readonly ExpenseSummary[], complete: boolean): Heap[] {
  const heaps: Heap[] = [];
  for (const expense of items) {
    const month = expense.spentOn.slice(0, 7);
    if (heaps.at(-1)?.month !== month) heaps.push({ month, items: [], total: null });
    heaps.at(-1)!.items.push(expense);
  }
  return heaps.map((heap, at) => ({
    ...heap,
    total:
      complete || at < heaps.length - 1
        ? heap.items.reduce((sum, { amountAed }) => sum + amountAed.amount, 0)
        : null,
  }));
}

const atOnce = 100;

/** My expenses, a hundred at a time. Filters are applied here, so for them everything is loaded. */
export function useExpenses() {
  const { show, q, order } = useFilter();
  const shown = useContext(ShownContext);
  const list = useInfiniteQuery<Schema<'ExpensePage'>, Problem>({
    queryKey: ['/expenses', { q, order }],
    queryFn: ({ pageParam, signal }) =>
      read(
        '/expenses',
        { query: { page: Number(pageParam), limit: atOnce, sort: order, ...(q ? { q } : null) } },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: ({ page, limit, total }) => (page * limit < total ? page + 1 : undefined),
    subscribed: shown,
    refetchInterval: shown ? 20_000 : false,
    placeholderData: keepPreviousData,
  });
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage, error } = list;
  useEffect(() => {
    if (show !== 'all' && hasNextPage && !isFetchingNextPage && !error) void fetchNextPage();
  }, [show, hasNextPage, isFetchingNextPage, fetchNextPage, error]);
  const all = useMemo(() => {
    // A new expense moves the others on by one place, so one of them can come twice.
    const known = new Map(
      (data?.pages ?? []).flatMap(({ items }) => items).map((one) => [one.id, one]),
    );
    return [...known.values()];
  }, [data]);
  const complete = data !== undefined && !hasNextPage;
  return {
    list,
    items: all.filter(fits[show]),
    complete,
    /** Nobody has ever added one. */
    none: complete && all.length === 0 && !q,
    /** How many a filter would show; undefined as long as that is not certain. */
    countOf: (which: Show) => (complete ? all.filter(fits[which]).length : undefined),
  };
}
