import type { Claim, PersonRef } from '@/api/types';
import { type Step, Way } from '@/design';
import { t } from '@/i18n/texts';

import { wayOf } from './way';

/** You, Omar, finance, paid: where a claim is. `me` is the person who reads it. */
export function ClaimWay({ claim, me }: { claim: Claim; me: string }) {
  const named = (person: PersonRef | null, otherwise: string) =>
    person?.id === me ? t.claim.you : person ? t.firstName(person.name) : otherwise;
  const steps = wayOf(claim).map((step): Step => {
    const words = { done: t.claim.wayDone, now: t.claim.wayNow, open: t.claim.wayOpen };
    const label = {
      owner: named(step.person, ''),
      manager: named(step.person, t.role.manager),
      finance: step.person?.id === me ? t.claim.you : t.claim.finance,
      paid: claim.state === 'closed' ? t.claimState('closed') : t.claim.paid,
    }[step.who];
    const day =
      step.who === 'paid' && claim.payment?.paidOn
        ? t.day(claim.payment.paidOn)
        : step.at
          ? t.nearDay(t.dayOf(step.at))
          : undefined;
    const note = day ?? (step.state === 'now' ? words.now : undefined);
    return { label, state: step.state, ...(note ? { note } : null) };
  });
  return <Way steps={steps} label={t.claim.way} />;
}
