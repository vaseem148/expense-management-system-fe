import type { ClaimState, ClaimSummary } from '@/api/types';
import { useGet } from '@/api/useApi';

/** My claims in the three heaps of the page. Those that came back stand before the drafts. */
export function sortClaims(items: readonly ClaimSummary[]) {
  const having = (...states: ClaimState[]) => items.filter(({ state }) => states.includes(state));
  const inHands = [...having('changes_requested'), ...having('draft')];
  const onTheWay = having('submitted', 'finance_review', 'approved', 'in_payment');
  const done = having('paid', 'closed', 'rejected');
  return { inHands, onTheWay, done, first: [...inHands, ...onTheWay, ...done][0]?.id ?? null };
}

export function useClaims() {
  const answer = useGet('/claims', { query: { limit: 100 } }, { live: true });
  return {
    answer,
    empty: answer.data?.items.length === 0,
    ...sortClaims(answer.data?.items ?? []),
  };
}
