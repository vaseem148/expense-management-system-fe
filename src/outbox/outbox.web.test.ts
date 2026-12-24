import 'fake-indexeddb/auto';

import { QueryClient } from '@tanstack/react-query';

import { setLastAnswer } from '@/api/carry';
import { useConnection } from '@/api/connection';
import { useSession } from '@/api/session';
import type { Receipt } from '@/api/types';
import { keyOf } from '@/api/useApi';
import { answerWith, priya, problem, type Seen, sessionOf } from '@/test/server';

import {
  arrival,
  clearOutbox,
  openPage,
  pace,
  save,
  startOutbox,
  takeBack,
  takeFiles,
  takeSample,
  throwAway,
  undo,
  useOutbox,
} from './outbox';
import { store } from './store';

const meals = '01a2a7ec-2200-7000-8000-000000000301';
const reading = (more: object = {}) => ({
  engine: 'ocr',
  fallback: null,
  outcome: 'complete',
  tookMs: 900,
  merchant: { value: 'Karak House', confidence: 96, sure: true },
  spentOn: { value: '2026-12-21', confidence: 93, sure: true },
  total: { value: { amount: 1850, currency: 'AED' }, confidence: 97, sure: true },
  vat: null,
  trn: null,
  invoiceNumber: null,
  invoiceKind: 'none',
  paidInCash: null,
  lines: [],
  category: { categoryId: meals, why: 'receipt_words', confidence: 80 },
  ...more,
});
const receipt = (id: string, state: Receipt['state'], read: object | null = null) => ({
  id,
  state,
  mediaType: 'image/jpeg',
  pages: 1,
  width: 800,
  height: 1200,
  sample: null,
  capturedAt: '2026-12-24T10:00:00Z',
  expenseId: null,
  duplicateOf: null,
  reading: read,
});

/** A server that behaves: it remembers what it got, and the same id or key does nothing a second time. */
function company() {
  const receipts = new Map<string, number>();
  const expenses = new Map<string, Record<string, unknown>>();
  const claims = new Map<string, { id: string; title: string; version: number; ids: string[] }>();
  const keys = new Map<string, string>();
  const claimOf = (one: { id: string; title: string; version: number; ids: string[] }) => ({
    ...one,
    state: 'draft',
    expenses: one.ids.map((id) => ({ id })),
  });
  const take = (id: string) => {
    if (!receipts.has(id)) receipts.set(id, 0);
    return Response.json(receipt(id, 'waiting'), { status: 202 });
  };
  const known = {
    'POST /auth/refresh': () => sessionOf(priya),
    'POST /receipts/sample': ({ body }: Seen) => take((body as { id: string }).id),
    'POST /receipts': ({ body }: Seen) =>
      take(/name="id"\r\n\r\n([^\r]+)/.exec(String(body))?.[1] ?? 'no id'),
    'POST /expenses': ({ body }: Seen) => {
      const expense = body as { id: string };
      if (!expenses.has(expense.id)) expenses.set(expense.id, { ...expense, version: 1 });
      return expenses.get(expense.id)!;
    },
    'GET /claims': () => ({ items: [...claims.values()].map(claimOf), total: claims.size }),
    'POST /claims': ({ body, headers }: Seen) => {
      const { title, expenseIds } = body as { title: string; expenseIds: string[] };
      const key = headers.get('Idempotency-Key')!;
      const id = keys.get(key) ?? `claim-${claims.size + 1}`;
      keys.set(key, id);
      if (!claims.has(id)) claims.set(id, { id, title, version: 1, ids: expenseIds });
      return claimOf(claims.get(id)!);
    },
  };
  const handlers: Record<string, (seen: Seen) => Response | object | Promise<Response | object>> = {
    ...known,
  };
  const server = answerWith(
    new Proxy(handlers, {
      get: (all, what: string) => {
        if (all[what]) return all[what];
        const [method, path = ''] = what.split(' ');
        const id = path.split('/')[2] ?? '';
        if (path.startsWith('/receipts/') && method === 'GET')
          return () => {
            if (!receipts.has(id)) return problem(404, 'not_found');
            const looks = receipts.get(id)! + 1;
            receipts.set(id, looks);
            return looks < 2 ? receipt(id, 'reading') : receipt(id, 'done', reading());
          };
        if (path.startsWith('/receipts/') && method === 'DELETE')
          return () => {
            receipts.delete(id);
            return new Response(null, { status: 204 });
          };
        if (path.startsWith('/claims/') && method === 'GET')
          return () => (claims.has(id) ? claimOf(claims.get(id)!) : problem(404, 'not_found'));
        if (path.startsWith('/claims/') && method === 'PUT')
          return ({ body }: Seen) => {
            const claim = claims.get(id)!;
            const { expenseIds, version } = body as { expenseIds: string[]; version: number };
            if (version !== claim.version) return problem(409, 'stale', { version: claim.version });
            claims.set(id, { ...claim, ids: expenseIds, version: version + 1 });
            return claimOf(claims.get(id)!);
          };
        if (path.startsWith('/expenses/') && method === 'GET')
          return () => expenses.get(id) ?? problem(404, 'not_found');
        if (path.startsWith('/expenses/') && method === 'DELETE')
          return () => {
            expenses.delete(id);
            return new Response(null, { status: 204 });
          };
        return undefined;
      },
    }),
  );
  return { ...server, receipts, expenses, claims, handlers };
}

const until = async (what: () => unknown, patience = 3_000) => {
  const end = Date.now() + patience;
  while (!what()) {
    if (Date.now() > end) throw new Error(`Waited in vain for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
};
const items = () => useOutbox.getState().items;
const picture = () => {
  const blob = new Blob(['a picture'], { type: 'image/jpeg' });
  return { name: 'karak.jpg', type: 'image/jpeg', size: blob.size, blob };
};
const newest = { kind: 'newest', title: 'December 2026' } as const;

let stop = () => {};
function begin() {
  const queries = new QueryClient();
  queries.setQueryData(keyOf('/reference', {}), {
    categories: [{ id: meals, code: 'travel_meal', unit: 'person' }],
  } as never);
  stop = startOutbox(queries);
}

beforeEach(async () => {
  pace.look = pace.laterLook = 2;
  pace.failed = [5];
  setLastAnswer(Date.now());
  useConnection.setState({ online: true, lostAt: null, waking: false });
  useSession.setState({ phase: 'in', me: priya });
  await clearOutbox();
  useOutbox.setState({ items: [], busy: {}, landed: {}, ready: false });
});
afterEach(() => stop());

test('a receipt goes up, is read, and becomes an expense in the newest draft', async () => {
  const server = company();
  begin();
  const close = openPage('page');
  await takeFiles([picture()], 'page', newest);
  const { id, expenseId } = items()[0]!;
  await until(() => items()[0]?.receipt?.state === 'done');
  expect(server.expenses.size).toBe(0);
  await save(id, { purpose: 'Early start' }, newest);
  const landed = await arrival(id, 2_000);
  expect(landed).toMatchObject({ expenseId, claim: { id: 'claim-1', title: 'December 2026' } });
  expect(server.expenses.get(expenseId)).toMatchObject({
    merchant: 'Karak House',
    spentOn: '2026-12-21',
    amount: { amount: 1850, currency: 'AED' },
    categoryId: meals,
    purpose: 'Early start',
    receiptId: id,
  });
  expect(items()).toEqual([]);
  expect(await store.file(id)).toBeNull();
  close();
});

test('without a network it waits on the device and goes up later, once', async () => {
  const server = company();
  let down = true;
  const upload = server.handlers['POST /receipts']!;
  server.handlers['POST /receipts'] = (seen) => {
    if (down) throw new TypeError('Failed to fetch');
    return upload(seen);
  };
  begin();
  await takeFiles([picture()], 'page', newest);
  const { id } = items()[0]!;
  await save(id, { merchant: 'Karak House', purpose: 'Early start' }, newest);
  await until(() => !useConnection.getState().online);
  expect(items()).toHaveLength(1);
  expect(await store.file(id)).toMatchObject({ name: 'karak.jpg' });
  down = false;
  useConnection.setState({ online: true, lostAt: null });
  await until(() => items().length === 0);
  expect(server.receipts.size).toBe(1);
  expect(server.expenses.size).toBe(1);
  expect([...server.claims.values()][0]!.ids).toHaveLength(1);
});

test('answers that get lost do not make anything twice', async () => {
  const server = company();
  for (const what of ['POST /receipts/sample', 'POST /expenses', 'POST /claims']) {
    const work = server.handlers[what]!;
    let lost = 0;
    // The server has done its work, and then the line breaks.
    server.handlers[what] = async (seen) => {
      const answer = await work(seen);
      if (lost++ === 0) throw new TypeError('Failed to fetch');
      return answer;
    };
  }
  begin();
  await takeSample('karak', 'page', newest);
  await save(items()[0]!.id, {}, { kind: 'new', key: 'one-key', title: 'Riyadh trip' });
  await until(() => {
    useConnection.setState({ online: true, lostAt: null });
    return items().length === 0;
  });
  expect(server.of('POST /expenses')).toHaveLength(2);
  expect(server.expenses.size).toBe(1);
  expect(server.claims.size).toBe(1);
  expect([...server.claims.values()][0]!.ids).toHaveLength(1);
});

test('it goes on after the app was closed in the middle', async () => {
  const server = company();
  server.handlers['POST /receipts'] = () => {
    throw new TypeError('Failed to fetch');
  };
  begin();
  await takeFiles([picture()], 'page', newest);
  const { id } = items()[0]!;
  await save(id, { purpose: 'Early start' }, newest);
  stop();
  useOutbox.setState({ items: [], busy: {}, landed: {}, ready: false });

  const later = company();
  useConnection.setState({ online: true, lostAt: null });
  begin();
  await until(() => useOutbox.getState().ready);
  await until(() => later.expenses.size === 1 && items().length === 0);
  expect([...later.expenses.values()][0]).toMatchObject({ purpose: 'Early start', receiptId: id });
});

test('several receipts that begin the same new claim end up in one', async () => {
  const server = company();
  begin();
  await takeFiles([picture(), picture(), picture()], 'page', newest);
  const trip = { kind: 'new', key: 'trip', title: 'Riyadh trip' } as const;
  await Promise.all(items().map((item) => save(item.id, {}, trip)));
  await until(() => items().length === 0);
  expect([...server.claims.values()].map((claim) => claim.ids.length)).toEqual([3]);
});

test('what the server refuses stays, with its reason, and the others go on', async () => {
  const server = company();
  const make = server.handlers['POST /expenses']!;
  server.handlers['POST /expenses'] = (seen) =>
    (seen.body as { merchant: string }).merchant === 'Tomorrow'
      ? problem(422, 'invalid')
      : make(seen);
  begin();
  await takeFiles([picture(), picture()], 'page', newest);
  const [bad, good] = items();
  await save(bad!.id, { merchant: 'Tomorrow' }, { kind: 'none' });
  await save(good!.id, {}, { kind: 'none' });
  await until(() => items().length === 1 && items()[0]!.refused);
  expect(items()[0]).toMatchObject({ id: bad!.id, refused: { step: 'create', code: 'invalid' } });
  expect(server.expenses.size).toBe(1);

  await takeBack(bad!.id, 'page');
  await save(bad!.id, { merchant: 'Today' }, { kind: 'none' });
  await until(() => items().length === 0);
  expect(server.expenses.size).toBe(2);
});

test('without a day or an amount it waits for the person', async () => {
  const server = company();
  begin();
  await takeSample('karak', 'page', { kind: 'none' });
  const { id } = items()[0]!;
  await save(id, { amount: null }, { kind: 'none' });
  await until(() => items()[0]?.receipt?.state === 'done');
  await new Promise((resolve) => setTimeout(resolve, 40));
  expect(server.of('POST /expenses')).toHaveLength(0);
  await save(id, { amount: { amount: 1900, currency: 'AED' } }, { kind: 'none' });
  await until(() => items().length === 0);
  expect([...server.expenses.values()][0]).toMatchObject({ amount: { amount: 1900 } });
});

test('throwing away and undo leave nothing on the server', async () => {
  const server = company();
  begin();
  await takeSample('karak', 'page', newest);
  await until(() => items()[0]?.receipt);
  const first = items()[0]!.id;
  await throwAway(first);
  await until(() => items().length === 0);
  expect(server.receipts.size).toBe(0);

  await takeSample('taxi', 'page', newest);
  const second = items()[0]!.id;
  await save(second, {}, { kind: 'none' });
  expect(await arrival(second, 2_000)).not.toBeNull();
  await undo(second);
  expect(server.expenses.size).toBe(0);
});

test('nobody sees or sends what belongs to somebody else', async () => {
  const server = company();
  server.handlers['POST /receipts'] = () => {
    throw new TypeError('Failed to fetch');
  };
  begin();
  await takeFiles([picture()], 'page', newest);
  await save(items()[0]!.id, {}, newest);
  const omar = { ...priya, person: { ...priya.person, id: 'somebody-else' } };
  const sent = server.of('POST /receipts').length;
  useSession.setState({ phase: 'in', me: omar });
  await until(() => useOutbox.getState().ready);
  expect(items()).toEqual([]);
  await new Promise((resolve) => setTimeout(resolve, 60));
  expect(server.of('POST /receipts').length).toBeLessThanOrEqual(sent + 1);
  useSession.setState({ phase: 'in', me: priya });
  await until(() => items().length === 1);
});
