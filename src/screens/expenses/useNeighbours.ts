import { useGet } from '@/api/useApi';

import type { Neighbour } from './OurFields';

/** The other receipts of a claim that can still be changed: often it was the same occasion, so their answers fit here too. */
export function useNeighbours(claimId: string | undefined, expenseId: string): Neighbour[] {
  const claim = useGet('/claims/{id}', { path: { id: claimId ?? '' } }, { when: Boolean(claimId) });
  return claim.data?.expenses.filter((one) => one.id !== expenseId) ?? [];
}
