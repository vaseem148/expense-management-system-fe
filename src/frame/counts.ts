import type { Home } from '@/api/types';
import { useGet } from '@/api/useApi';
import { useDecisions } from '@/desk/decisions';
import { usePins } from '@/desk/pins';
import { notCountedYet } from '@/desk/resting';

import type { PlaceKey } from './places';

/** What waits for this person at a place: the red numbers of the navigation. */
export function countsOf(home: Home | undefined): Partial<Record<PlaceKey, number>> {
  if (!home) return {};
  return {
    approvals: home.approvals?.waiting.count ?? 0,
    cards: home.finance ? home.finance.openCards.count : home.mine.cardsWithoutReceipt.count,
  };
}

/** The numbers of the server without what was decided on this device a moment ago. */
export function useCounts(): Partial<Record<PlaceKey, number>> {
  const { data, dataUpdatedAt } = useGet('/home', {}, { live: 20_000 });
  const decided = useDecisions(({ made }) => notCountedYet(made, dataUpdatedAt));
  const pinned = usePins(({ made }) =>
    notCountedYet(made, dataUpdatedAt, ({ action }) => action === 'match'),
  );
  const { approvals = 0, cards = 0 } = countsOf(data);
  return { approvals: Math.max(0, approvals - decided), cards: Math.max(0, cards - pinned) };
}
