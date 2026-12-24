import type { Problem } from '@/api/problem';
import { useSession } from '@/api/session';
import type { ClaimSummary } from '@/api/types';
import { read, write } from '@/api/useApi';
import { t } from '@/i18n/texts';

import { whoWasQuicker } from './inbox';
import { madeFor, resting } from './resting';

type Decided = Pick<ClaimSummary, 'id' | 'version' | 'title'>;

export type Decision =
  | { action: 'approve' | 'request_changes' | 'reject'; claim: Decided; reason: string }
  /** Clean claims, all at once. */
  | { action: 'approve_together'; claims: readonly Decided[] };

const last = { keepalive: true };

const store = resting<Decision>({
  marks: (decision) =>
    decision.action === 'approve_together' ? decision.claims : [decision.claim],
  async send(decision, key) {
    if (decision.action !== 'approve_together') {
      const { claim, action, reason } = decision;
      const body = { action, reason, version: claim.version };
      await write('post', '/claims/{id}/actions', { path: { id: claim.id }, body }, key, last);
      return null;
    }
    const claims = decision.claims.map(({ id, version }) => ({ id, version }));
    const { results } = await write('post', '/approvals', { body: { claims } }, key, last);
    const ids = results.filter((one) => one.problem).map((one) => one.id);
    return ids.length ? { ids, text: t.approvals.leftOver(ids.length) } : null;
  },
  whyNot,
});

export const useDecisions = store.use;
export const decide = store.add;
export const undo = store.undo;
export const sendDecisions = store.flush;
export const listen = store.listen;
export const isMade = madeFor<Decision>;
export type Made = NonNullable<ReturnType<typeof isMade>>;

/** Mostly somebody else decided first. Then we say who, and when. */
async function whyNot(decision: Decision, problem: Problem): Promise<string> {
  if (decision.action === 'approve_together') return t.problem(problem);
  const { id, title } = decision.claim;
  const about = title ? `${t.quote(title)}: ` : '';
  if (problem.status === 409)
    try {
      const claim = await read('/claims/{id}', { path: { id } });
      const quicker = whoWasQuicker(claim, useSession.getState().me?.person.id ?? '');
      if (quicker)
        return `${about}${t.decidedMeanwhile(quicker.kind, quicker.by?.name ?? null, quicker.at)}`;
    } catch {
      // Then the plain sentence has to do.
    }
  return `${about}${t.problem(problem)}`;
}
