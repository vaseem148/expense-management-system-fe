import 'fake-indexeddb/auto';

import type { Category, Claim, ExpenseCheck, Finding, NewExpense, Receipt } from '@/api/types';
import { t } from '@/i18n/texts';
import type { Capture } from '@/outbox/capture';
import { example, find, openPage, pressOn, seen, until, write } from '@/test/desk';

import { WorkStep } from './WorkStep';

const id = '01a2a7ec-2200-7000-8000-000000000901';
const guests = 'Sana Iqbal, Blue Dune Trading';
const lunch = { purpose: 'Lunch about the contract', attendees: guests, units: 3 };
const sure = <Value,>(value: Value) => ({ value, confidence: 95, sure: true });

/** The receipt of a lunch with clients, just read. The server finds in it whatever `rules` say. */
async function openLunch(rules: (expense: NewExpense) => Finding[]) {
  const [receipt, claim, check, reference] = await Promise.all([
    example<Receipt>(`/receipts/${id}`, 'employee'),
    example<Claim>(`/claims/${id}`, 'employee'),
    example<ExpenseCheck>('/expenses/check', 'employee', 'POST'),
    example<{ categories: Category[] }>('/reference', 'employee'),
  ]);
  const meal = reference.categories.find(({ code }) => code === 'client_meal')!;
  const item: Capture = {
    id,
    owner: '',
    capturedAt: '2026-12-24T10:00:00Z',
    sample: null,
    picture: null,
    edits: {},
    claim: { kind: 'one', id: claim.id, title: claim.title },
    wish: 'hold',
    page: null,
    receipt: {
      ...receipt,
      id,
      state: 'done',
      reading: {
        ...receipt.reading!,
        outcome: 'complete',
        fallback: null,
        merchant: sure('Saffron Table Restaurant'),
        spentOn: sure('2026-12-22'),
        total: sure({ amount: 46200, currency: 'AED' }),
        vat: null,
        trn: null,
        invoiceNumber: null,
        category: { categoryId: meal.id, why: 'receipt_words', confidence: 90 },
      },
    },
    expenseId: '01a2a7ec-2200-7000-8000-000000000902',
    version: null,
    refused: null,
  };
  await openPage(
    <WorkStep
      item={item}
      place={null}
      saving={false}
      onEdits={() => {}}
      onSave={() => {}}
      onThrowAway={() => {}}
      onClose={() => {}}
    />,
    'employee',
    {
      'GET /claims/{id}': () => ({ ...claim, expenses: [{ ...claim.expenses[0]!, ...lunch }] }),
      'POST /expenses/check': ({ body }: { body: NewExpense }) => ({
        ...check,
        findings: rules(body),
      }),
    } as never,
  );
}

test('a meal with clients: the end of the strip names what is still open, and the other receipt of the claim answers it', async () => {
  // Like the rule of the server: what for, who, and nobody meets a client alone.
  await openLunch(({ purpose, attendees, units }) => {
    const fields = [
      ...(purpose ? [] : (['purpose'] as const)),
      ...(attendees ? [] : (['attendees'] as const)),
      ...(units > 1 ? [] : (['units'] as const)),
    ];
    return fields.length ? [{ code: 'incomplete', severity: 'stop', details: { fields } }] : [];
  });

  await until(() => seen(t.stillOpen(['purpose', 'attendees', 'units'])));
  expect(seen(t.capture.toCheck(0))).toBe(false);
  // It stops nothing: the receipt goes into the claim now, and the claim asks for the rest before it is sent.
  expect(seen(t.capture.stopped(1))).toBe(false);
  expect(find('button', t.capture.add)?.getAttribute('aria-disabled')).not.toBe('true');

  await pressOn('button', guests);
  expect((find('textbox', t.capture.attendees) as HTMLInputElement).value).toBe(guests);
  expect((find('textbox', t.capture.people) as HTMLInputElement).value).toBe('3');
  await until(() => seen(t.stillOpen(['purpose'])));

  await pressOn('button', lunch.purpose);
  await until(() => seen(t.capture.toCheck(0)));
  expect(seen(t.stillOpen(['purpose']))).toBe(false);
});

test('a company card has paid it: one press says so, and what still wants a sentence is counted until it has one', async () => {
  await openLunch(({ paidWith }) => [
    ...(paidWith === 'own_money'
      ? [{ code: 'paid_by_card', severity: 'stop', details: {} } as const]
      : []),
    { code: 'unusual_amount', severity: 'warn', details: {} },
  ]);

  await until(() => seen(t.capture.stopped(1)));
  expect(seen(t.capture.toCheck(2))).toBe(true);
  expect(find('button', t.capture.add)).toBeUndefined();

  await pressOn('button', t.capture.wasCompanyCard);
  await until(() => find('button', t.capture.add) !== undefined);
  expect(seen(t.capture.stopped(1))).toBe(false);
  expect(seen(t.paidWith.own_money)).toBe(false);
  expect(seen(t.capture.toCheck(1))).toBe(true);

  await write(t.capture.sayWhy, 'The client chose the place.');
  await until(() => seen(t.capture.toCheck(0)));
});
