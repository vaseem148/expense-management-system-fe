import type { Schema } from '@/api/types';
import { example, find, openPage, pressOn, screenOf, seen, until, write } from '@/test/desk';
import { clear } from '@/test/web';

import { VatScreen } from './VatScreen';

type Report = Schema<'VatReport'>;
type Line = Schema<'VatLine'>;

const aed = (amount: number) => ({ amount, currency: 'AED' as const });

/** The report of the examples with one line of our own in it. */
async function reportWith(change: (line: Line) => Line): Promise<Report> {
  const report = await example<Report>('/vat/quarters/2026-Q4');
  const items = [change(report.items[0]!)];
  return { ...report, items, total: 1 };
}

const reason = (code: string, basis: 'law' | 'judgement', article: string) =>
  ({ code, basis, article, details: {} }) as unknown as Schema<'VatReason'>;

beforeEach(() => screenOf(1440));
afterEach(clear);

it('decides only with a sentence, and sends it with the version of the line', async () => {
  const report = await reportWith((line) => ({
    ...line,
    demoShared: false,
    version: 7,
    vat: {
      status: 'review',
      onReceipt: aed(900),
      reclaimed: aed(0),
      reasons: [reason('entertainment', 'judgement', 'reg:53:1:a')],
      decision: null,
    },
  }));
  const server = await openPage(<VatScreen />, 'finance', {
    'GET /vat/quarters/{quarter}': () => report as never,
  });
  await until(() => find('button', 'Cannot') !== undefined);
  await pressOn('button', 'Cannot');
  await until(() => find('textbox', 'Why?') !== undefined);
  await pressOn('button', 'Save');
  expect(seen('One sentence is needed.')).toBe(true);
  expect(server.seen.some((one) => one.operation === 'PUT /expenses/{id}/vat')).toBe(false);
  await write('Why?', 'Dinner with a client');
  await pressOn('button', 'Save');
  await until(() => server.seen.some((one) => one.operation === 'PUT /expenses/{id}/vat'));
  expect(server.seen.find((one) => one.operation === 'PUT /expenses/{id}/vat')?.body).toEqual({
    decision: 'refuse',
    note: 'Dinner with a client',
    version: 7,
  });
});

it('writes the request for an invoice into the claim once, however often it is pressed', async () => {
  const report = await reportWith((line) => ({
    ...line,
    demoShared: false,
    vat: {
      status: 'evidence_missing',
      onReceipt: aed(900),
      reclaimed: aed(0),
      reasons: [reason('trn_missing', 'law', 'reg:59:2:b')],
      decision: null,
    },
  }));
  const server = await openPage(<VatScreen />, 'finance', {
    'GET /vat/quarters/{quarter}': () => report as never,
  });
  const shop = report.items[0]!.supplier;
  await until(() => find('row', new RegExp(shop)) !== undefined || seen(shop));
  await pressOn('row', new RegExp(shop));
  const ask = () => find('button', /^Ask .* for a tax invoice$/);
  await until(() => ask() !== undefined && ask()!.getAttribute('aria-disabled') === null);
  await pressOn('button', /^Ask .* for a tax invoice$/);
  await until(() => find('button', 'Written into the claim') !== undefined);
  await pressOn('button', 'Written into the claim');
  const written = server.seen.filter((one) => one.operation === 'POST /claims/{id}/comments');
  expect(written).toHaveLength(1);
  expect(written[0]?.body).toEqual({ text: expect.stringContaining(shop) });
});
