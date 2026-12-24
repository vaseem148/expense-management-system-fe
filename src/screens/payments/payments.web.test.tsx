import type { Schema } from '@/api/types';
import { example, find, openPage, pressOn, screenOf, seen, until, write } from '@/test/desk';
import { clear } from '@/test/web';

import { PaymentPage } from './PaymentScreen';
import { PaymentsScreen } from './PaymentsScreen';

const gone: string[] = [];
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({}) }));
jest.mock('@/frame/paths', () => ({
  go: (path: string) => mockGo(path),
  backTo: () => undefined,
  link: (path: string) => ({ href: path, onPress: () => undefined }),
}));
const mockGo = (path: string) => void gone.push(path);

const act = 'POST /payments/{id}/actions';

beforeEach(() => {
  screenOf(1440);
  gone.length = 0;
});
afterEach(clear);

it('pays the claims that were not taken out, once, and opens the new payment', async () => {
  const ready = await example<Schema<'PayableList'>>('/payments/ready');
  const claims = ready.items
    .filter((one) => one.problem === null)
    .flatMap((one) => one.claims.map((given) => given.claim));
  const [first, ...others] = claims;
  const server = await openPage(<PaymentsScreen />, 'finance');
  await until(() => find('button', 'Make a payment') !== undefined);
  await pressOn('button', 'Make a payment');
  const box = new RegExp(`^${first!.title}`);
  await until(() => find('checkbox', box) !== undefined);
  await pressOn('checkbox', box);
  if (others.length === 0) {
    expect(find('button', 'Create')?.getAttribute('aria-disabled')).toBe('true');
    await pressOn('checkbox', box);
  }
  await pressOn('button', 'Create');
  await until(() => gone.length > 0);
  const made = server.seen.filter((one) => one.operation === 'POST /payments');
  expect(made).toHaveLength(1);
  expect(made[0]?.body).toEqual({
    claimIds: (others.length ? others : [first!]).map((claim) => claim.id),
  });
  expect(gone[0]).toMatch(/^\/payments\//);
});

it('asks for the day before it says that the bank has paid', async () => {
  const payment = await example<Schema<'Payment'>>('/payments/1');
  const open = {
    ...payment,
    state: 'ready',
    paidOn: null,
    actions: ['paid', 'cancel'],
    version: 3,
  };
  const server = await openPage(<PaymentPage id={payment.id} />, 'finance', {
    'GET /payments/{id}': () => open as never,
  });
  await until(() => find('button', 'Mark as paid') !== undefined);
  await pressOn('button', 'Mark as paid');
  await until(() => seen('This cannot be undone.'));
  expect(server.seen.some((one) => one.operation === act)).toBe(false);
  await pressOn('button', 'Mark as paid');
  await until(() => server.seen.some((one) => one.operation === act));
  expect(server.seen.filter((one) => one.operation === act)[0]?.body).toEqual({
    action: 'paid',
    paidOn: expect.stringMatching(/^\d{4}-\d\d-\d\d$/),
    reason: '',
    version: 3,
  });
});

it('does not cancel a payment without a reason', async () => {
  const payment = await example<Schema<'Payment'>>('/payments/1');
  const open = {
    ...payment,
    state: 'ready',
    paidOn: null,
    actions: ['paid', 'cancel'],
    version: 3,
  };
  const server = await openPage(<PaymentPage id={payment.id} />, 'finance', {
    'GET /payments/{id}': () => open as never,
  });
  await until(() => find('button', 'Cancel this payment') !== undefined);
  await pressOn('button', 'Cancel this payment');
  await until(() => find('textbox', 'Why?') !== undefined);
  await pressOn('button', 'Cancel this payment');
  expect(server.seen.some((one) => one.operation === act)).toBe(false);
  await write('Why?', 'Wrong day');
  await pressOn('button', 'Cancel this payment');
  await until(() => server.seen.some((one) => one.operation === act));
  expect(server.seen.find((one) => one.operation === act)?.body).toMatchObject({
    action: 'cancel',
    paidOn: null,
    reason: 'Wrong day',
  });
});
