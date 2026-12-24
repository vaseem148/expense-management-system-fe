import type { Schema } from '@/api/types';
import { example, find, openPage, pressOn, screenOf, until, write } from '@/test/desk';
import { clear } from '@/test/web';

import { BudgetPage } from './BudgetPage';
import { BudgetsScreen } from './BudgetsScreen';

jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({}) }));
jest.mock('@/frame/paths', () => ({
  backTo: () => undefined,
  link: (path: string) => ({ href: path, onPress: () => undefined }),
}));

const strategy = '01a2a7ec-2200-7000-8000-000000000201';
const save = 'PUT /budgets/{departmentId}/{month}';

const stale = () =>
  Response.json(
    { type: 'https://masroof.example/problems/stale', title: 'stale', status: 409, code: 'stale' },
    { status: 409, headers: { 'content-type': 'application/problem+json' } },
  );

beforeEach(() => screenOf(1440));
afterEach(clear);

it('opens the own department at once for a manager, who can change nothing there', async () => {
  const server = await openPage(<BudgetsScreen />, 'manager');
  await until(() => server.seen.some((one) => one.path.startsWith(`/budgets/${strategy}/`)));
  await until(() => find('heading', 'Strategy') !== undefined);
  expect(server.seen.some((one) => one.operation === 'GET /budgets')).toBe(false);
  expect(find('button', 'Change the budget')).toBeUndefined();
});

it('keeps the typed amount when somebody else was quicker, and saves it over the new version', async () => {
  const detail = await example<Schema<'BudgetDetail'>>(`/budgets/${strategy}/2026-12`);
  const theirs = { amount: 61_000_00, currency: 'AED' };
  let version = 1;
  const server = await openPage(<BudgetPage department={strategy} start="2026-12" />, 'finance', {
    'GET /budgets/{departmentId}/{month}': () => {
      const changed = version === 2 ? { budget: theirs, version } : { version };
      return { ...detail, budget: { ...detail.budget, ...changed } } as never;
    },
    [save]: (seen: { body: unknown }) => {
      if ((seen.body as { version: number }).version === 2) return detail.budget as never;
      version = 2;
      return stale();
    },
  });
  await until(() => find('button', 'Change the budget') !== undefined);
  await pressOn('button', 'Change the budget');
  await until(() => find('textbox', 'Budget for December 2026') !== undefined);
  await write('Budget for December 2026', '50,000');
  await pressOn('button', 'Save');
  await until(() => server.seen.some((one) => one.operation === save));
  const field = () => find('textbox', 'Budget for December 2026') as HTMLInputElement;
  await until(() => document.body.textContent.includes('61,000'));
  expect(field().value).toContain('50,000');
  await pressOn('button', 'Save');
  await until(() => server.seen.filter((one) => one.operation === save).length === 2);
  expect(server.seen.findLast((one) => one.operation === save)?.body).toMatchObject({
    amount: { amount: 50_000_00 },
    version: 2,
  });
});

it('saves the new budget with the version it was read with', async () => {
  const server = await openPage(<BudgetPage department={strategy} start="2026-12" />, 'finance');
  await until(() => find('button', 'Change the budget') !== undefined);
  await pressOn('button', 'Change the budget');
  await until(() => find('textbox', 'Budget for December 2026') !== undefined);
  await write('Budget for December 2026', '50,000');
  await pressOn('switch', 'Also for the months after');
  await pressOn('button', 'Save');
  await until(() => server.seen.some((one) => one.operation === save));
  expect(server.seen.filter((one) => one.operation === save)).toEqual([
    expect.objectContaining({
      path: `/budgets/${strategy}/2026-12`,
      body: { amount: { amount: 50_000_00, currency: 'AED' }, andAfter: true, version: 1 },
    }),
  ]);
});
