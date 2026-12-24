import type { Schema } from '@/api/types';

import { bestFirst, type Chosen, move, paymentsFor, stillThere, toDo } from './pairing';

const columns = { payments: ['p1', 'p2', 'p3'], receipts: ['r1', 'r2'] };
const start: Chosen = { side: 'payments', payment: null, receipt: null };

it('walks through both columns with the arrows', () => {
  let at = move(start, columns, 'down');
  expect(at.payment).toBe('p1');
  at = move(at, columns, 'down');
  expect(at.payment).toBe('p2');
  at = move(at, columns, 'other');
  expect(at).toEqual({ side: 'receipts', payment: 'p2', receipt: 'r1' });
  at = move(move(move(at, columns, 'down'), columns, 'down'), columns, 'down');
  expect(at.receipt).toBe('r2');
  at = move(at, columns, 'other');
  expect(at).toEqual({ side: 'payments', payment: 'p2', receipt: 'r2' });
  expect(move(move(move(at, columns, 'up'), columns, 'up'), columns, 'up').payment).toBe('p1');
  expect(move(at, columns, 'clear')).toEqual({ side: 'payments', payment: null, receipt: null });
});

it('has nothing to choose in an empty column', () => {
  const empty = { payments: [], receipts: [] };
  expect(move(start, empty, 'down')).toEqual(start);
  expect(move(start, empty, 'other')).toEqual({ side: 'receipts', payment: null, receipt: null });
});

it('forgets a choice that has left the list', () => {
  const at: Chosen = { side: 'payments', payment: 'p2', receipt: 'r1' };
  expect(stillThere(at, columns)).toBe(at);
  expect(stillThere(at, { payments: ['p1'], receipts: ['r1'] })).toEqual({ ...at, payment: null });
});

const payment = (id: string, happenedOn: string, receipt?: string, score = 80) =>
  ({
    id,
    happenedOn,
    state: 'open',
    suggestion: receipt ? { expense: { id: receipt }, score, reasons: [] } : null,
  }) as unknown as Schema<'Transaction'>;

it('lights up the payments of a receipt, the surest first, and puts partners on top', () => {
  const all = [
    payment('p1', '2026-12-20', 'r1', 60),
    payment('p2', '2026-12-20', 'r2'),
    payment('p3', '2026-12-20', 'r1', 90),
  ];
  const scores = paymentsFor('r1', all);
  expect([...scores]).toEqual([
    ['p3', 90],
    ['p1', 60],
  ]);
  expect(bestFirst(all, (one) => one.id, scores).map((one) => one.id)).toEqual(['p3', 'p1', 'p2']);
});

it('shows what a visitor of the demo can work on before the payments of the shared company', () => {
  const shared = { ...payment('shared', '2026-12-01'), demoShared: true };
  const own = { ...payment('mine', '2026-12-20'), demoShared: false };
  expect(toDo([shared, own]).alone.map((one) => one.id)).toEqual(['mine', 'shared']);
});

it('parts open payments into those with a suggestion and those alone, the oldest first', () => {
  const matched = { ...payment('done', '2026-12-01', 'r9'), state: 'matched' as const };
  const list = toDo([
    payment('new', '2026-12-20'),
    matched,
    payment('old', '2026-12-02'),
    payment('s', '2026-12-10', 'r1'),
  ]);
  expect(list.alone.map((one) => one.id)).toEqual(['old', 'new']);
  expect(list.suggested.map((one) => one.id)).toEqual(['s']);
});
