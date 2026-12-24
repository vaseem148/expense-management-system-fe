import { dayInDubai, formatsOf, hourInDubai } from './format';
import { counted, countedArabic, pluralForm } from './plural';

const en = formatsOf('en');
const ar = formatsOf('ar');
const now = '2026-12-24';
const aed = (amount: number) => ({ amount, currency: 'AED' });

it.each(['en', 'ar'] as const)('chooses the plural form in %s as Unicode does', (language) => {
  const rules = new Intl.PluralRules(language);
  for (let count = 0; count <= 1213; count++)
    expect([count, pluralForm(count, language)]).toEqual([count, rules.select(count)]);
});

it('puts the number into its form', () => {
  const days = counted({ zero: 'no days', one: '# day', other: '# days' });
  expect([0, 1, 2, 1204].map(days)).toEqual(['no days', '1 day', '2 days', '1,204 days']);
  const arabic = countedArabic({
    zero: 'لا أيام',
    one: 'يوم واحد',
    two: 'يومان',
    few: '# أيام',
    many: '# يوماً',
    other: '# يوم',
  });
  expect([0, 1, 2, 3, 11, 100, 103].map(arabic)).toEqual([
    'لا أيام',
    'يوم واحد',
    'يومان',
    '3 أيام',
    '11 يوماً',
    '100 يوم',
    '103 أيام',
  ]);
});

it('writes money in sentences', () => {
  expect(en.money(aed(6600))).toBe('AED 66.00');
  expect(en.money({ amount: 4200, currency: 'USD' })).toBe('USD 42.00');
  expect(en.money(aed(-8600))).toBe('AED \u221286.00');
  expect(en.roughly(aed(25_100_049))).toBe('AED 251,000');
  expect(ar.money(aed(6600))).toBe('66.00 درهم');
  expect(ar.money({ amount: 4200, currency: 'USD' })).toBe('42.00 دولار');
  expect(ar.money(aed(-8600))).toBe('\u2066\u221286.00\u2069 درهم');
  expect(ar.money({ amount: 4200, currency: 'CHF' })).toBe('42.00 \u2068CHF\u2069');
});

it('writes days', () => {
  expect(en.day('2026-12-21', now)).toBe('21 Dec');
  expect(en.day('2025-12-21', now)).toBe('21 Dec 2025');
  expect(ar.day('2026-12-21', now)).toBe('21 ديسمبر');
  expect(en.longDay('2026-12-28')).toBe('28 December 2026');
  expect(en.fullDay('2026-12-19')).toBe('Saturday 19 December');
  expect(ar.fullDay('2026-12-19')).toBe('السبت 19 ديسمبر');
  expect(en.monthName('2026-11')).toBe('November');
  expect([0, 1, 2, 6, 7].map((ago) => en.nearDay(`2026-12-${24 - ago}`, now))).toEqual([
    'Today',
    'Yesterday',
    'Tuesday',
    'Friday',
    '17 Dec',
  ]);
  expect(en.nearDay('2026-12-28', now)).toBe('28 Dec');
  expect(ar.nearDay('2026-12-22', now)).toBe('الثلاثاء');
  expect(en.quarter('2026-Q4')).toBe('Q4 2026');
  expect(ar.quarter('2026-Q4')).toBe('الربع الرابع 2026');
});

it('writes ranges', () => {
  expect(en.range('2026-12-02', '2026-12-09', now)).toBe('2 to 9 Dec');
  expect(en.range('2026-12-09', '2026-12-09', now)).toBe('9 Dec');
  expect(en.range('2026-11-28', '2026-12-03', now)).toBe('28 Nov to 3 Dec');
  expect(en.range('2025-12-28', '2026-01-03', now)).toBe('28 Dec 2025 to 3 Jan');
  expect(en.range('2025-11-28', '2025-12-03', now)).toBe('28 Nov to 3 Dec 2025');
  expect(ar.range('2026-12-02', '2026-12-09', now)).toBe('من 2 إلى 9 ديسمبر');
});

it('reads every clock as if it hung in Dubai', () => {
  expect(en.time('2026-12-24T10:05:00Z')).toBe('14:05');
  expect(dayInDubai('2026-12-24T20:30:00Z')).toBe('2026-12-25');
  expect(hourInDubai('2026-12-24T20:30:00Z')).toBe(0);
  expect(en.when('2026-12-23T20:30:00Z', now)).toBe('Today, 00:30');
  expect(ar.when('2026-12-22T10:05:00Z', now)).toBe('الثلاثاء، 14:05');
});

it('takes first names, lists and quotes in both languages', () => {
  expect(en.firstName({ en: 'Omar Haddad', ar: 'عمر حداد' })).toBe('Omar');
  expect(ar.firstName({ en: 'Omar Haddad', ar: 'عمر حداد' })).toBe('عمر');
  expect(ar.firstName({ en: 'Abdul Rahman Said', ar: 'عبد الرحمن سعيد' })).toBe('عبد الرحمن');
  expect(en.list(['the shop'])).toBe('the shop');
  expect(en.list(['the shop', 'the date', 'the total'])).toBe('the shop, the date and the total');
  expect(ar.list(['المتجر', 'الفئة'])).toBe('المتجر والفئة');
});

it('keeps the direction of a name in the other script', () => {
  expect(en.quote('Karak House')).toBe('“Karak House”');
  expect(en.quote('بقالة النور')).toBe('“\u2068بقالة النور\u2069”');
  expect(ar.quote('Karak House')).toBe('«\u2068Karak House\u2069»');
  expect(ar.quote('بقالة النور')).toBe('«بقالة النور»');
});
