import type { Claim, Expense, ExpenseSummary } from '@/api/types';
import { t } from '@/i18n/texts';
import { moveTo } from '@/screens/claims/useMove';
import { example, find, openPage, pressOn, seen, until, write } from '@/test/desk';

import { ExpensePanel } from './ExpensePanel';
import { byMonth, fits } from './useExpenses';

const address = '/expenses/01a2a7ec-2200-7000-8000-000000000501';

/** The expense of the contract as one of mine that can be changed. */
async function expenseOf(more: Partial<Expense>): Promise<Expense> {
  const [expense, me] = await Promise.all([
    example<Expense>(address, 'employee'),
    example<{ person: Expense['owner'] }>('/me', 'employee'),
  ]);
  const owner = { ...expense.owner, id: me.person.id };
  return { ...expense, owner, editable: true, findings: [], purpose: '', version: 3, ...more };
}

const summary = (id: string, spentOn: string, amount: number, more: Partial<ExpenseSummary> = {}) =>
  ({
    id,
    spentOn,
    amountAed: { amount, currency: 'AED' },
    claim: null,
    findings: { stop: 0, warn: 0, inform: 1 },
    paidWith: 'own_money',
    receiptId: id,
    ...more,
  }) as ExpenseSummary;

test('a month has its sum only when nothing of it is missing', () => {
  const items = [
    summary('a', '2026-12-20', 1850),
    summary('b', '2026-12-02', 100),
    summary('c', '2026-11-30', 700),
  ];
  expect(byMonth(items, false).map(({ month, total }) => [month, total])).toEqual([
    ['2026-12', 1950],
    ['2026-11', null],
  ]);
  expect(byMonth(items, true)[1]?.total).toBe(700);
});

test('every filter shows what it says', () => {
  const claim = { id: 'x', number: null, title: 'Trip', state: 'draft' } as const;
  const inClaim = summary('a', '2026-12-20', 1, { claim, paidWith: 'company_card' });
  const odd = summary('b', '2026-12-20', 1, {
    findings: { stop: 0, warn: 1, inform: 0 },
    receiptId: null,
  });
  expect([inClaim, odd].filter(fits.loose)).toEqual([odd]);
  expect([inClaim, odd].filter(fits.check)).toEqual([odd]);
  expect([inClaim, odd].filter(fits.card)).toEqual([inClaim]);
  expect([inClaim, odd].filter(fits.noReceipt)).toEqual([odd]);
});

test('what was changed is saved once with everything else of the expense', async () => {
  let now = await expenseOf({});
  const sent: Record<string, unknown>[] = [];
  await openPage(<ExpensePanel id={now.id} />, 'employee', {
    'GET /expenses/{id}': () => now,
    'PUT /expenses/{id}': ({ body }: { body: Record<string, unknown> }) => {
      sent.push(body);
      now = { ...now, purpose: String(body.purpose), version: now.version + 1 };
      return now;
    },
  } as never);
  await until(() => find('textbox', t.capture.purpose) !== undefined);
  expect(find('button', t.act.save)).toBeUndefined();
  await write(t.capture.purpose, 'Taxi to the client');
  const button = find('button', t.act.save)!;
  button.click();
  button.click();
  await until(() => seen(t.page.saved));
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    purpose: 'Taxi to the client',
    merchant: now.merchant,
    amount: now.amount,
    receiptId: now.receiptId,
    version: 3,
  });
  expect(find('button', t.act.save)).toBeUndefined();
});

test('somebody else was faster: the new values are shown and what was typed stays', async () => {
  let now = await expenseOf({ merchant: 'Karak House' });
  await openPage(<ExpensePanel id={now.id} />, 'employee', {
    'GET /expenses/{id}': () => now,
    'PUT /expenses/{id}': () => {
      now = { ...now, merchant: 'Karak House, Al Quoz', version: 9 };
      return new Response(
        JSON.stringify({ type: 'about:blank', title: 'Stale', status: 409, code: 'stale' }),
        { status: 409, headers: { 'content-type': 'application/problem+json' } },
      );
    },
  } as never);
  await until(() => find('textbox', t.capture.purpose) !== undefined);
  await write(t.capture.purpose, 'Taxi to the client');
  await pressOn('button', t.act.save);
  await until(() => seen(t.expense.changedElsewhere));
  expect(seen(/Karak House, Al Quoz/i)).toBe(true);
  expect((find('textbox', t.capture.purpose) as HTMLInputElement).value).toBe('Taxi to the client');
  await pressOn('link', t.page.useNew);
  expect((find('textbox', t.capture.purpose) as HTMLInputElement).value).toBe('');
});

test('saved, but the answer got lost: the second try is no clash', async () => {
  let now = await expenseOf({});
  await openPage(<ExpensePanel id={now.id} />, 'employee', {
    'GET /expenses/{id}': () => now,
    'PUT /expenses/{id}': ({ body }: { body: { version: number; purpose: string } }) => {
      if (body.version === now.version) {
        now = { ...now, purpose: body.purpose, version: now.version + 1 };
        throw new TypeError('Failed to fetch');
      }
      return new Response(JSON.stringify({ title: 'Stale', status: 409, code: 'stale' }), {
        status: 409,
        headers: { 'content-type': 'application/problem+json' },
      });
    },
  } as never);
  await until(() => find('textbox', t.capture.purpose) !== undefined);
  await write(t.capture.purpose, 'Taxi to the client');
  await pressOn('button', t.act.save);
  await until(() => find('button', t.act.save) === undefined);
  expect((find('textbox', t.capture.purpose) as HTMLInputElement).value).toBe('Taxi to the client');
  expect(seen(t.expense.changedElsewhere)).toBe(false);
  expect(seen(t.problem({ code: 'stale' }))).toBe(false);
});

test('nothing can be changed after it was handed in', async () => {
  const claim = {
    id: address.slice(10),
    number: 'C-2026-00418',
    title: 'Trip',
    state: 'submitted',
  };
  const sent = await expenseOf({ editable: false, claim: claim as Expense['claim'] });
  await openPage(<ExpensePanel id={sent.id} />, 'employee', {
    'GET /expenses/{id}': () => sent,
  } as never);
  await until(() => seen(t.expense.sentTo(null)));
  expect(find('textbox', t.capture.purpose)).toBeUndefined();
  expect(find('button', t.expense.delete)).toBeUndefined();
});

test('an expense is taken out of its old claim before it goes into the new one', async () => {
  const calls: string[] = [];
  const claims: Record<string, Pick<Claim, 'title' | 'version'> & { expenses: { id: string }[] }> =
    {
      old: { title: 'Old', version: 2, expenses: [{ id: 'a' }, { id: 'b' }] },
      new: { title: 'New', version: 7, expenses: [{ id: 'c' }] },
    };
  await openPage(null, 'employee', {
    'GET /claims/{id}': ({ path }: { path: string }) => claims[path.split('/').at(-1)!],
    'PUT /claims/{id}': ({
      path,
      body,
    }: {
      path: string;
      body: { expenseIds: string[]; version: number };
    }) => {
      calls.push(`${path.split('/').at(-1)} ${body.version}: ${body.expenseIds.join(' ')}`);
      return claims.new;
    },
  } as never);
  const claim = { id: 'old', number: null, title: 'Old', state: 'draft' } as const;
  await moveTo({ kind: 'one', id: 'new', title: 'New' }, [
    { id: 'a', claim },
    { id: 'd', claim: null },
  ]);
  expect(calls).toEqual(['old 2: b', 'new 7: c a d']);
});
