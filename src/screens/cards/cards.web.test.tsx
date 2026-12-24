import { act } from 'react';

import type { Schema } from '@/api/types';
import { sendPins, usePins } from '@/desk/pins';
import { example, find, openPage, pressOn, screenOf, seen, until, write } from '@/test/desk';
import { clear, press } from '@/test/web';

import { CardsScreen } from './CardsScreen';

jest.mock('@/frame/paths', () => ({
  go: () => undefined,
  link: (path: string) => ({ href: path, onPress: () => undefined }),
}));

const action = 'POST /cards/transactions/{id}/actions';
const list = '/cards/transactions?scope=company&state=open&limit=100';

beforeEach(() => {
  screenOf(1440);
  usePins.setState({ made: new Map(), stuck: 0 });
});
afterEach(async () => {
  await act(async () => sendPins());
  await clear();
});

const rowOf = (name: RegExp) => find('option', name);

it('pins with the keyboard alone, and nothing leaves before "Undo" is over', async () => {
  const page = await example<Schema<'TransactionPage'>>(list);
  const payment = page.items.find((one) => one.suggestion)!;
  const server = await openPage(<CardsScreen />, 'finance');
  await until(() => rowOf(/HARBOUR/) !== undefined);
  // The first payment is chosen from the start, but it does not take the keyboard.
  expect(rowOf(/HARBOUR/)?.getAttribute('aria-selected')).toBe('true');
  expect(document.activeElement).not.toBe(rowOf(/HARBOUR/));
  await press('ArrowDown');
  expect(rowOf(/HARBOUR/)?.getAttribute('aria-selected')).not.toBe('true');
  await press('ArrowUp');
  expect(document.activeElement).toBe(rowOf(/HARBOUR/));
  // On the row that has the keyboard, not on the page: that is where a person presses it.
  await press('Enter', document.activeElement!);
  await until(() => rowOf(/HARBOUR/) === undefined);
  expect(server.seen.some((one) => one.operation === action)).toBe(false);
  await act(async () => sendPins());
  expect(server.seen.filter((one) => one.operation === action)).toEqual([
    expect.objectContaining({
      path: expect.stringContaining(payment.id),
      body: {
        action: 'match',
        expenseId: payment.suggestion!.expense.id,
        note: '',
        version: payment.version,
      },
    }),
  ]);
});

it('takes a refused pair back with "Undo", and the server never hears of it', async () => {
  const server = await openPage(<CardsScreen />, 'finance');
  await until(() => rowOf(/HARBOUR/) !== undefined);
  await press('Backspace');
  await until(() => seen('No receipt fits'));
  await pressOn('button', 'Undo');
  await until(() => find('button', 'Pin together')?.getAttribute('aria-disabled') === null);
  await act(async () => sendPins());
  expect(server.seen.some((one) => one.operation === action)).toBe(false);
});

it('says the sum once more before a payment becomes private, and sends the note with it', async () => {
  screenOf(390);
  const server = await openPage(<CardsScreen />, 'employee');
  await until(() => find('button', 'Choose another receipt') !== undefined);
  await pressOn('button', 'Choose another receipt');
  await until(() => seen('Receipts that could fit'));
  await pressOn('button', 'It was private');
  await until(() => find('textbox', 'Note') !== undefined);
  expect(seen(/Mark AED 231\.00 at HARBOUR GRILL DUBAI as private/)).toBe(true);
  await write('Note', 'Weekend trip');
  await pressOn('button', 'It was private');
  await until(() => server.seen.some((one) => one.operation === action));
  expect(server.seen.find((one) => one.operation === action)?.body).toMatchObject({
    action: 'private',
    note: 'Weekend trip',
  });
});
