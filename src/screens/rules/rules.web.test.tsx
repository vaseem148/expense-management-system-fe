import { act } from 'react';

import type { Schema } from '@/api/types';
import { example, find, openPage, pressOn, screenOf, seen, until, write } from '@/test/desk';
import { clear } from '@/test/web';

import { numberOf } from './RuleSheet';
import { RulesScreen } from './RulesScreen';

type Rule = Schema<'Rule'>;
const put = 'PUT /rules/{code}';

/** The list of the contract, and a server that takes every change. */
async function open(role: 'employee' | 'admin') {
  let { items } = await example<{ items: Rule[] }>('/rules', role);
  return openPage(<RulesScreen />, role, {
    'GET /rules': () => ({ items }) as never,
    [put]: ({ path, body }) => {
      const code = path.split('/')[2];
      const { version, ...wish } = body as Schema<'RuleUpdate'>;
      const changed = {
        ...items.find((rule) => rule.code === code)!,
        ...wish,
        version: version + 1,
      };
      items = items.map((rule) => (rule.code === code ? changed : rule));
      return changed as never;
    },
  });
}

beforeEach(() => screenOf(1440));
afterEach(clear);

it('shows everybody the rules as sentences, with the words that people read', async () => {
  await open('employee');
  await until(() => seen('Above AED 50.00 a receipt is needed.'));
  expect(seen('This is what Masroof checks before you submit.')).toBe(true);
  await until(() => seen('The company does not pay for: Traffic fine.'));
  expect(seen('A receipt is missing. Above AED 50.00 one is needed.')).toBe(true);
  const hotel = [...document.querySelectorAll('[role=row]')].find((row) =>
    row.textContent?.includes('Hotel'),
  );
  for (const sum of ['800.00', '1,100.00', '1,600.00']) expect(hotel?.textContent).toContain(sum);
  expect(document.querySelectorAll('[role=switch], [role=radio]')).toHaveLength(0);
  expect(find('button', /receipt is needed/)).toBeUndefined();
});

it('changes how strong a rule is with one press, and the example with it', async () => {
  const server = await open('admin');
  await until(() => find('radiogroup', /^Receipt needed/) !== undefined);
  const group = find('radiogroup', /^Receipt needed/)!;
  const warns = [...group.querySelectorAll<HTMLElement>('[role=radio]')].find(
    (one) => one.textContent === 'Warns',
  )!;
  expect(warns.getAttribute('aria-checked')).toBe('false');
  await act(async () => warns.click());
  await until(() => warns.getAttribute('aria-checked') === 'true');
  await until(() => server.seen.some((one) => one.operation === put));
  expect(server.seen.find((one) => one.operation === put)).toMatchObject({
    path: '/rules/receipt_missing',
    body: {
      active: true,
      severity: 'warn',
      settings: { above: { amount: 5000, currency: 'AED' } },
      version: 1,
    },
  });
});

it('changes a value right in its sentence, and says what people will read before it is saved', async () => {
  const server = await open('admin');
  await until(() => find('button', /Above AED 50\.00 a receipt is needed/) !== undefined);
  await pressOn('button', /Above AED 50\.00 a receipt is needed/);
  await write('From which amount?', '0.50');
  await pressOn('button', 'Save');
  expect(seen('A limit must be at least AED 1.00.')).toBe(true);
  expect(server.seen.some((one) => one.operation === put)).toBe(false);

  await write('From which amount?', '75');
  await until(() => seen('Above AED 75.00 one is needed.'));
  await pressOn('button', 'Save');
  await until(() => seen('Above AED 75.00 a receipt is needed.'));
  expect(server.seen.find((one) => one.operation === put)?.body).toMatchObject({
    settings: { above: { amount: 7500, currency: 'AED' } },
  });
});

it('changes the limit of one grade and leaves all others as they are', async () => {
  const server = await open('admin');
  await until(() => seen('1,600.00') && seen('Hotel'));
  const hotel = [...document.querySelectorAll<HTMLElement>('[data-row]')].find((row) =>
    row.textContent?.includes('Hotel'),
  )!;
  await act(async () => hotel.click());
  await write('Partner', '2,000');
  await pressOn('button', 'Save');
  await until(() => seen('2,000.00'));
  const { settings } = server.seen.find((one) => one.operation === put)!
    .body as Schema<'RuleUpdate'>;
  const before = (await example<{ items: Rule[] }>('/rules', 'admin')).items[0]!.settings.limits!;
  const isHotel = (one: Schema<'CategoryLimit'>) => one.categoryId.endsWith('303');
  expect(settings.limits!.filter((one) => !isHotel(one))).toEqual(
    before.filter((one) => !isHotel(one)),
  );
  expect(
    settings.limits!.filter(isHotel).map((one) => [one.grade, one.per, one.limit.amount]),
  ).toEqual([
    [null, 'night', 80_000],
    ['principal', 'night', 110_000],
    ['partner', 'night', 200_000],
  ]);
});

it('reads numbers as people type them', () => {
  expect(['3.5', '3,5', ' 60 ', '٦٠', '٣٫٥'].map(numberOf)).toEqual([3.5, 3.5, 60, 60, 3.5]);
  expect(['', 'sixty', '3.', '-2'].map(numberOf)).toEqual([null, null, null, null]);
});
