import type { Claim } from '@/api/types';

import { wayOf } from './way';

const person = (id: string) => ({ id, name: { en: id, ar: id }, departmentId: 'd' });
const claim = (state: Claim['state'], history: [string, string][], more: Partial<Claim> = {}) =>
  ({
    state,
    owner: person('priya'),
    needsFinance: false,
    waitingFor: null,
    payment: null,
    history: history.map(([kind, by], at) => ({
      id: `${at}`,
      kind,
      by: person(by),
      at: `t${at}`,
      text: '',
    })),
    ...more,
  }) as unknown as Claim;
const short = (given: Claim) =>
  wayOf(given)
    .map((step) => `${step.who} ${step.state}`)
    .join(', ');

const sent: [string, string] = ['submitted', 'priya'];

it.each<[string, Claim, string]>([
  ['a draft', claim('draft', [['created', 'priya']]), 'owner now, manager open, paid open'],
  ['with the manager', claim('submitted', [sent]), 'owner done, manager now, paid open'],
  [
    'with the manager, finance follows',
    claim('submitted', [sent], { needsFinance: true }),
    'owner done, manager now, finance open, paid open',
  ],
  [
    'with finance',
    claim('finance_review', [sent, ['manager_approved', 'omar']], { needsFinance: true }),
    'owner done, manager done, finance now, paid open',
  ],
  [
    'of the managing partner',
    claim('finance_review', [sent], { needsFinance: true }),
    'owner done, finance now, paid open',
  ],
  [
    'sent back',
    claim('changes_requested', [sent, ['changes_requested', 'omar']]),
    'owner now, manager open, paid open',
  ],
  [
    'sent again: the approval from before no longer counts',
    claim('submitted', [sent, ['manager_approved', 'omar'], ['changes_requested', 'sara'], sent], {
      needsFinance: true,
    }),
    'owner done, manager now, finance open, paid open',
  ],
  [
    'rejected by the manager',
    claim('rejected', [sent, ['rejected', 'omar']]),
    'owner done, manager stopped, paid open',
  ],
  [
    'rejected by finance',
    claim('rejected', [sent, ['manager_approved', 'omar'], ['rejected', 'sara']], {
      needsFinance: true,
    }),
    'owner done, manager done, finance stopped, paid open',
  ],
  [
    'approved',
    claim('approved', [sent, ['manager_approved', 'omar']]),
    'owner done, manager done, paid now',
  ],
  [
    'paid',
    claim('paid', [sent, ['manager_approved', 'omar'], ['paid', 'sara']]),
    'owner done, manager done, paid done',
  ],
])('%s', (_, given, expected) => {
  expect(short(given)).toBe(expected);
});

it('names the manager who has it, who approved it or who said no', () => {
  const waiting = claim('submitted', [sent], {
    waitingFor: { step: 'manager', person: person('omar') },
  });
  expect(wayOf(waiting)[1]?.person?.id).toBe('omar');
  const approved = claim('approved', [sent, ['manager_approved', 'omar']]);
  expect(wayOf(approved)[1]).toMatchObject({ person: { id: 'omar' }, at: 't1' });
  expect(wayOf(claim('rejected', [sent, ['rejected', 'omar']]))[1]?.person?.id).toBe('omar');
});
