import type { ClaimState, LocalText } from '@/api/types';
import { Badge, type BadgeTone, type IconName } from '@/design';
import { t } from '@/i18n/texts';

const looks: Record<ClaimState, { tone: BadgeTone; icon: IconName }> = {
  draft: { tone: 'plain', icon: 'edit' },
  submitted: { tone: 'wait', icon: 'hourglass' },
  finance_review: { tone: 'wait', icon: 'hourglass' },
  changes_requested: { tone: 'marker', icon: 'reply' },
  approved: { tone: 'ok', icon: 'check' },
  in_payment: { tone: 'ok', icon: 'payment' },
  paid: { tone: 'done', icon: 'check' },
  closed: { tone: 'done', icon: 'check' },
  rejected: { tone: 'bad', icon: 'close' },
};

/** The state of a claim in a word or two: "With Omar", "Paid 14 Dec". */
export function ClaimBadge({
  state,
  person = null,
  paidOn = null,
}: {
  state: ClaimState;
  /** Who has it now. */
  person?: LocalText | null;
  paidOn?: string | null;
}) {
  return <Badge {...looks[state]} label={t.claimState(state, { person, paidOn })} />;
}
