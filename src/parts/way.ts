import type { Claim, PersonRef } from '@/api/types';

export type WayStep = {
  who: 'owner' | 'manager' | 'finance' | 'paid';
  state: 'done' | 'now' | 'open' | 'stopped';
  /** The person of this step, as far as it is known. */
  person: PersonRef | null;
  /** When it was done. */
  at: string | null;
};

type Given = Pick<Claim, 'state' | 'owner' | 'needsFinance' | 'waitingFor' | 'history' | 'payment'>;

/** Where a claim is: from the person who spent the money, over those who decide, to the money coming back. */
export function wayOf(claim: Given): WayStep[] {
  const { state } = claim;
  const sent = claim.history.findLastIndex((entry) => entry.kind === 'submitted');
  const since = sent < 0 ? [] : claim.history.slice(sent);
  const step = (kind: string) => since.findLast((entry) => entry.kind === kind);
  const manager = step('manager_approved');
  const finance = step('finance_approved');
  const withOwner = state === 'draft' || state === 'changes_requested';
  const refused = state === 'rejected' ? step('rejected') : undefined;
  const through = ['approved', 'in_payment', 'paid', 'closed'].includes(state);
  // The claim of the managing partner has no manager above it and goes to finance at once.
  const skipped = !manager && (state === 'finance_review' || (through && finance !== undefined));

  const steps: WayStep[] = [
    {
      who: 'owner',
      state: withOwner ? 'now' : 'done',
      person: claim.owner,
      at: withOwner ? null : (claim.history[sent]?.at ?? null),
    },
  ];
  if (!skipped)
    steps.push({
      who: 'manager',
      state:
        manager || through ? 'done' : refused ? 'stopped' : state === 'submitted' ? 'now' : 'open',
      person:
        (manager ?? refused)?.by ??
        (claim.waitingFor?.step === 'manager' ? claim.waitingFor.person : null),
      at: manager?.at ?? null,
    });
  if (claim.needsFinance || skipped || finance || state === 'finance_review')
    steps.push({
      who: 'finance',
      state:
        finance || through
          ? 'done'
          : refused && (manager || skipped)
            ? 'stopped'
            : state === 'finance_review'
              ? 'now'
              : 'open',
      person: finance?.by ?? null,
      at: finance?.at ?? null,
    });
  steps.push({
    who: 'paid',
    state: state === 'paid' || state === 'closed' ? 'done' : through ? 'now' : 'open',
    person: null,
    at: null,
  });
  return steps;
}
