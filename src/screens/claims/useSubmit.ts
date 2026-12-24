import type { Claim } from '@/api/types';
import { keyOf, useSend } from '@/api/useApi';
import { useToast } from '@/design';
import { t } from '@/i18n/texts';

type Which = Pick<Claim, 'id' | 'version'>;

/** Under which name a claim that came back with an answer is kept. */
export const asClaim = (claim: Claim) => keyOf('/claims/{id}', { path: { id: claim.id } });

/** Handing a claim in and taking it back. It is offered in more than one place and says the same everywhere. */
export function useSubmit() {
  const toast = useToast();
  const { send, busy, problem, clear } = useSend('post', '/claims/{id}/actions', {
    keepAs: asClaim,
  });

  async function withdraw({ id, version }: Which): Promise<void> {
    const body = { action: 'withdraw', reason: '', version } as const;
    if (await send({ path: { id }, body })) toast({ text: t.claim.withdrawn });
  }

  /** `answer`: to the question with which it came back. */
  async function submit({ id, version }: Which, answer = ''): Promise<Claim | null> {
    const body = { action: 'submit', reason: answer.trim(), version } as const;
    const sent = await send({ path: { id }, body });
    if (!sent) return null;
    const { waitingFor } = sent;
    toast({
      text:
        waitingFor?.step === 'finance'
          ? t.claimState('finance_review')
          : t.claim.sentTo(waitingFor?.person?.name ?? null),
      ...(sent.actions.includes('withdraw')
        ? { action: { label: t.act.undo, onPress: () => void withdraw(sent) } }
        : null),
    });
    return sent;
  }

  return { submit, withdraw, busy, problem, clear };
}
