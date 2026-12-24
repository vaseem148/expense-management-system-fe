import { useMemo } from 'react';

import type { Money } from '@/api/types';
import { useGet } from '@/api/useApi';
import { isMade, useDecisions } from '@/desk/decisions';
import { sortInbox } from '@/desk/inbox';

export const sumOf = (claims: readonly { total: Money }[]): Money => ({
  amount: claims.reduce((sum, claim) => sum + claim.total.amount, 0),
  currency: 'AED',
});

/** What waits for me, without what I have just decided. */
export function useInbox() {
  const list = useGet('/approvals', { query: { limit: 100 } }, { live: true });
  const made = useDecisions((all) => all.made);
  const items = list.data?.items;
  const inbox = useMemo(() => {
    const here = items ?? [];
    const decided = here.filter((item) => isMade(made, item.claim)).map((item) => item.claim.id);
    return sortInbox(here, new Set(decided));
  }, [items, made]);
  const claims = [...inbox.clean, ...inbox.odd].map((item) => item.claim);
  return {
    ...inbox,
    claims,
    /** More than one page waits: then there is no honest sum. */
    all: (list.data?.total ?? 0) - (items?.length ?? 0) + claims.length,
    total: sumOf(claims),
    ready: list.data !== undefined,
    problem: list.data ? null : list.error,
    again: () => void list.refetch(),
    trying: list.isFetching,
  };
}
export type InboxNow = ReturnType<typeof useInbox>;
