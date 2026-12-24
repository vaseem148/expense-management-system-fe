import type { Claim, Home, Schema } from '@/api/types';
import { example, find, openPage, pressOn, screenOf, seen, until } from '@/test/desk';
import { clear } from '@/test/web';

import { HomeScreen } from './HomeScreen';
import { needsOf } from './needs';

const gone: string[] = [];
const mockGo = (path: string) => void gone.push(path);
jest.mock('@/frame/paths', () => ({
  go: (path: string) => mockGo(path),
  link: (path: string) => ({ onPress: () => mockGo(path) }),
}));

type Claims = Schema<'ClaimPage'>;

/** The first claim of the contract's list, as a claim in this state. */
async function claims(change: Partial<Claims['items'][number]>): Promise<Claims> {
  const page = await example<Claims>('/claims', 'employee');
  return { ...page, items: [{ ...page.items[0]!, ...change }], total: 1 };
}

beforeEach(() => {
  screenOf(1440);
  gone.length = 0;
});
afterEach(clear);

it('shows an employee the month, where the money is, and the question of a claim that came back', async () => {
  const { id } = await example<Claim>('/claims/1', 'employee');
  await openPage(<HomeScreen />, 'employee', {
    'GET /claims': async ({ query }) =>
      (query.includes('changes_requested')
        ? await claims({ id, state: 'changes_requested', title: 'Riyadh kick-off trip' })
        : await claims({ state: 'submitted' })) as never,
    'GET /claims/{id}': async () => {
      const claim = await example<Claim>('/claims/1', 'employee');
      const entry = {
        ...claim.history[0]!,
        id: 'question',
        kind: 'changes_requested' as const,
        by: { id: 'omar', name: { en: 'Omar Haddad', ar: 'عمر حداد' }, departmentId: 'd' },
        text: 'Who was at the table?',
      };
      return { ...claim, history: [...claim.history, entry] } as never;
    },
  });
  await until(() => seen('Your December'));
  expect(seen('2,786.45')).toBe(true);
  expect(seen('AED 467 more than by this day in November.')).toBe(true);
  for (const line of ['Waiting for approval', 'On its way to you', 'In your drafts'])
    expect(seen(line)).toBe(true);
  await until(() => seen('Omar asks: Who was at the table?'));
  expect(seen('Riyadh kick-off trip')).toBe(true);
  await pressOn('button', /1 claim came back with a question/);
  expect(gone).toEqual([`/claims/${id}`]);
});

it('hands in a draft from here, and offers nothing for one that a rule stops', async () => {
  let findings = { stop: 1, warn: 0, inform: 0 };
  const draft = () =>
    claims({
      id: 'draft',
      state: 'draft',
      title: 'Client visits',
      expenses: 2,
      version: 3,
      findings,
    });
  const replies = { 'GET /claims': async () => (await draft()) as never };
  await openPage(<HomeScreen />, 'employee', replies);
  await until(() => seen('Latest expenses'));
  await until(() => seen('In your drafts'));
  expect(find('button', /^Submit/)).toBeUndefined();
  await clear();

  findings = { stop: 0, warn: 1, inform: 0 };
  const server = await openPage(<HomeScreen />, 'employee', replies);
  await until(() => find('button', 'Submit “Client visits”') !== undefined);
  await pressOn('button', 'Submit “Client visits”');
  await until(() => server.seen.some((one) => one.operation === 'POST /claims/{id}/actions'));
  const sent = server.seen.find((one) => one.operation === 'POST /claims/{id}/actions');
  expect(sent).toMatchObject({
    path: '/claims/draft/actions',
    body: { action: 'submit', version: 3 },
  });
});

it('leads a manager to the claims that wait and shows the budget of the department', async () => {
  await openPage(<HomeScreen />, 'manager');
  await until(() => seen('5 claims wait for you'));
  expect(seen('3 claims are clean')).toBe(true);
  expect(seen('Your department in December')).toBe(true);
  await until(() => find('img', /Strategy: 27,341 of 45,000 dirhams spent/) !== undefined);
  await pressOn('button', /5 claims wait for you/);
  await pressOn('button', 'Budgets');
  expect(gone).toEqual(['/approvals', '/budgets/01a2a7ec-2200-7000-8000-000000000201']);
});

it('gives finance its own list, and an administrator only the numbers', async () => {
  await openPage(<HomeScreen />, 'finance');
  await until(() => seen('The company in December'));
  for (const line of [
    '2 approved claims can be paid',
    '14 card payments have no receipt',
    '6 VAT lines wait for a decision',
    '9 VAT lines lack their proof',
    'VAT you can reclaim this quarter',
  ])
    expect(seen(line)).toBe(true);
  await clear();

  const home = await example<Home>('/home', 'finance');
  await openPage(<HomeScreen />, 'admin', {
    'GET /home': () => ({ ...home, approvals: null }) as never,
  });
  await until(() => seen('Nothing waits for you.'));
  expect(seen('VAT you can reclaim this quarter')).toBe(true);
  expect(seen('14 card payments have no receipt')).toBe(false);
});

it('invites somebody who has nothing yet to try a receipt', async () => {
  const server = await openPage(<HomeScreen />, 'employee');
  server.be('empty');
  await clear();
  await openPage(<HomeScreen />, 'employee', {
    'GET /home': async () => {
      const home = await example<Home>('/home', 'employee');
      const none = { count: 0, total: { amount: 0, currency: 'AED' as const } };
      return {
        ...home,
        mine: Object.fromEntries(Object.keys(home.mine).map((key) => [key, none])),
        month: { ...home.month, total: none.total, previous: none.total, categories: [], days: [] },
        activity: [],
      } as never;
    },
    'GET /expenses': async () =>
      ({ ...(await example<Schema<'ExpensePage'>>('/expenses')), items: [], total: 0 }) as never,
  });
  await until(() => seen('Photograph your first receipt, or take one of ours.'));
  // The bones of the list go when its answer is there: that may be a moment after the invitation.
  await until(() => !seen('Latest expenses'));
  await pressOn('button', 'Try a sample receipt');
  expect(gone).toEqual(['/capture?sample=karak']);
});

it('says that it did not load, and tries again', async () => {
  let broken = true;
  const home = await example<Home>('/home', 'employee');
  await openPage(<HomeScreen />, 'employee', {
    'GET /home': () =>
      broken
        ? Response.json(
            { type: 'x', title: 'x', status: 403, code: 'wrong_state' },
            { status: 409 },
          )
        : (home as never),
  });
  await until(() => seen('This did not load.'));
  broken = false;
  await pressOn('button', 'Try again');
  await until(() => seen('Your December'));
});

it('puts what is most pressing first', async () => {
  const home = await example<Home>('/home', 'employee');
  expect(needsOf(home, 'employee').map((need) => need.key)).toEqual([
    'sentBack',
    'cardsWithoutReceipt',
    'loose',
    'draftClaims',
  ]);
});
