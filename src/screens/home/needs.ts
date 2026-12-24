import type { Home, Role, Tally } from '@/api/types';
import type { IconName } from '@/design';

export type NeedKey =
  | 'sentBack'
  | 'approvals'
  | 'cardsWithoutReceipt'
  | 'loose'
  | 'draftClaims'
  | 'toPay'
  | 'openCards'
  | 'vatReview'
  | 'vatMissing';

export type Need = { key: NeedKey; icon: IconName; path: string; tally: Tally };

/**
 * What waits for this person: one line for each number that is not zero, the most pressing first. Administrators see the numbers of
 * finance on their strip, but nothing of it waits for them.
 */
export function needsOf({ mine, approvals, finance }: Home, role: Role): Need[] {
  const desk = role === 'finance' ? finance : null;
  const all: (Omit<Need, 'tally'> & { tally: Tally | undefined })[] = [
    { key: 'sentBack', icon: 'reply', path: '/claims', tally: mine.sentBack },
    { key: 'approvals', icon: 'approve', path: '/approvals', tally: approvals?.waiting },
    { key: 'cardsWithoutReceipt', icon: 'card', path: '/cards', tally: mine.cardsWithoutReceipt },
    { key: 'loose', icon: 'expense', path: '/expenses?show=loose', tally: mine.loose },
    { key: 'draftClaims', icon: 'claim', path: '/claims', tally: mine.drafts },
    { key: 'toPay', icon: 'payment', path: '/payments', tally: desk?.toPay },
    { key: 'openCards', icon: 'card', path: '/cards', tally: desk?.openCards },
    { key: 'vatReview', icon: 'vat', path: '/vat', tally: desk?.vatReview },
    { key: 'vatMissing', icon: 'flag', path: '/vat', tally: desk?.vatMissing },
  ];
  return all.filter((need): need is Need => (need.tally?.count ?? 0) > 0);
}

/** Nothing has ever happened here: no receipt, no claim, nothing paid. */
export const isNew = ({ mine, month, approvals, finance }: Home): boolean =>
  !approvals?.waiting.count &&
  !finance &&
  month.total.amount === 0 &&
  Object.values(mine).every((tally) => tally.count === 0);
