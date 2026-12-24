import { addDays, formatDay, parseDay, weeksOf } from './dates';
import { formatAmount, parseAmount } from './money';

it.each([
  [124000, 'AED', '1,240.00'],
  [5, 'AED', '0.05'],
  [0, 'AED', '0.00'],
  [-8600, 'AED', '\u221286.00'],
  [128430000, 'AED', '1,284,300.00'],
  [1234567, 'KWD', '1,234.567'],
  [4200, 'JPY', '4,200'],
])('writes %d %s as %s', (amount, currency, text) => {
  expect(formatAmount(amount, currency)).toBe(text);
});

it.each([
  ['1,240.5', 124050],
  ['1240,50', 124050],
  ['1.240,50', 124050],
  ['1,240', 124000],
  ['1.240', 124000],
  ['1,284,300', 128430000],
  ['186', 18600],
  ['.5', null],
  ['0.5', 50],
  ['١٢٤٠٫٥', 124050],
  ['12.345,678', null],
  ['12.', 1200],
  ['abc', null],
  ['', null],
  ['99999999999', null],
])('reads the amount %s', (text, amount) => {
  expect(parseAmount(text)).toBe(amount);
});

it('reads back every amount it writes', () => {
  for (let amount = 0; amount < 3_000_000; amount += 997)
    for (const currency of ['AED', 'KWD', 'JPY'])
      expect(parseAmount(formatAmount(amount, currency), currency)).toBe(amount);
});

it.each([
  ['24.12.2026', '2026-12-24'],
  ['24/12/26', '2026-12-24'],
  ['24 Dec', '2026-12-24'],
  ['25 Dec', '2025-12-25'],
  ['3.1', '2026-01-03'],
  ['2026-02-28', '2026-02-28'],
  ['31.2.2026', null],
  ['yesterday', null],
])('reads the day %s', (text, day) => {
  expect(parseDay(text, '2026-12-24')).toBe(day);
});

it('knows its calendar', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(formatDay('2026-12-24', 'en')).toBe('24 Dec');
  const weeks = weeksOf('2026-12');
  expect(weeks[0]).toEqual([
    null,
    '2026-12-01',
    '2026-12-02',
    '2026-12-03',
    '2026-12-04',
    '2026-12-05',
    '2026-12-06',
  ]);
  expect(weeks.flat().filter(Boolean)).toHaveLength(31);
});
