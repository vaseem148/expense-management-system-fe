import type { Claim, ClaimSummary, Expense } from '@/api/types';
import { t } from '@/i18n/texts';
import { example, find, openPage, pressOn, seen, until, write } from '@/test/desk';

import { ClaimPanel, whyNotYet } from './ClaimPanel';
import { sortClaims } from './useClaims';

const finding = (code: string, severity: string) =>
  ({ code, severity, details: {} }) as unknown as Expense['findings'][number];

/** The claim of the contract, changed so that it is mine and in this state. */
async function claimOf(more: Partial<Claim>): Promise<Claim> {
  const [claim, me] = await Promise.all([
    example<Claim>('/claims/01a2a7ec-2200-7000-8000-000000000501', 'employee'),
    example<{ person: Claim['owner'] }>('/me', 'employee'),
  ]);
  const owner = { ...claim.owner, id: me.person.id };
  const expenses = claim.expenses.map((one) => ({ ...one, findings: [], justification: '' }));
  return { ...claim, owner, expenses, ...more };
}

type Sent = { action: string; reason: string; version: number };

test('a draft is sent once, also with two taps, and can be taken back', async () => {
  const draft = await claimOf({
    state: 'draft',
    actions: ['edit', 'delete', 'submit'],
    version: 4,
  });
  const sent: Sent[] = [];
  let now = draft;
  const manager = { ...draft.owner, id: draft.id, name: { en: 'Omar Haddad', ar: 'عمر حداد' } };
  await openPage(<ClaimPanel id={draft.id} />, 'employee', {
    'GET /claims/{id}': () => now,
    'POST /claims/{id}/actions': async ({ body }: { body: Sent }) => {
      sent.push(body);
      now =
        body.action === 'submit'
          ? {
              ...now,
              state: 'submitted',
              actions: ['withdraw'],
              version: 5,
              waitingFor: { step: 'manager', person: manager },
            }
          : { ...draft, version: 6 };
      return now;
    },
  } as never);
  const label = t.claim.submit(draft.total);
  await until(() => find('button', label) !== undefined);
  const button = find('button', label)!;
  button.click();
  button.click();
  await until(() => seen(t.claim.sentTo(manager.name)));
  expect(sent).toEqual([{ action: 'submit', reason: '', version: 4 }]);
  expect(find('button', t.claim.withdraw)).toBeDefined();
  await pressOn('button', t.act.undo);
  await until(() => seen(t.claim.withdrawn));
  expect(sent[1]).toEqual({ action: 'withdraw', reason: '', version: 5 });
});

test('the answer to a question goes along when it is sent again', async () => {
  const claim = await claimOf({ state: 'changes_requested', actions: ['edit', 'submit'] });
  const asked: Claim['history'][number] = {
    id: claim.id,
    kind: 'changes_requested',
    at: claim.createdAt,
    by: { ...claim.owner, name: { en: 'Omar Haddad', ar: 'عمر حداد' } },
    text: 'Who was at the table?',
  };
  const sent: Sent[] = [];
  await openPage(<ClaimPanel id={claim.id} />, 'employee', {
    'GET /claims/{id}': () => ({ ...claim, history: [...claim.history, asked] }),
    'POST /claims/{id}/actions': ({ body }: { body: Sent }) => {
      sent.push(body);
      return { ...claim, state: 'submitted', actions: ['withdraw'] };
    },
  } as never);
  await until(() => seen('Who was at the table?'));
  await write(t.claim.yourAnswer, 'Two people of the client');
  await pressOn('button', t.claim.submitAgain);
  await until(() => sent.length === 1);
  expect(sent[0]?.reason).toBe('Two people of the client');
});

test('says in one sentence what has to be done before it can be sent', async () => {
  const claim = await claimOf({});
  const [first] = claim.expenses as [Expense];
  const having = (...findings: Expense['findings']) => ({
    expenses: [{ ...first, merchant: 'Karak House', findings }],
  });
  expect(whyNotYet(having())).toBeNull();
  expect(whyNotYet(having(finding('over_limit', 'inform')))).toBeNull();
  expect(whyNotYet(having(finding('over_limit', 'warn')))).toBe(t.claim.sayWhyFirst('Karak House'));
  expect(whyNotYet(having(finding('incomplete', 'stop')))).toBe(t.claim.fillInFirst('Karak House'));
  expect(whyNotYet(having(finding('receipt_missing', 'stop'), finding('incomplete', 'stop')))).toBe(
    t.claim.stopped(2),
  );
  const said = having(finding('over_limit', 'warn'));
  said.expenses[0]!.justification = 'Dinner with four guests';
  expect(whyNotYet(said)).toBeNull();
});

test('what came back stands before the drafts', () => {
  const of = (id: string, state: Claim['state']) => ({ id, state }) as ClaimSummary;
  const heaps = sortClaims([
    of('a', 'draft'),
    of('b', 'paid'),
    of('c', 'changes_requested'),
    of('d', 'in_payment'),
  ]);
  expect(heaps.inHands.map(({ id }) => id)).toEqual(['c', 'a']);
  expect(heaps.onTheWay.map(({ id }) => id)).toEqual(['d']);
  expect(heaps.done.map(({ id }) => id)).toEqual(['b']);
  expect(heaps.first).toBe('c');
});
