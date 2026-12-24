import type { Category, Schema } from '@/api/types';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';

import { exampleOf } from './ruleExample';

const category = (code: string, name: string): Category => ({
  id: code,
  code,
  name: { en: name, ar: name },
  icon: code,
  unit: 'none',
  vatStatus: 'review',
  allowed: true,
});
const known = {
  categories: [
    category('hotel', 'Hotel'),
    category('taxi', 'Taxi'),
    category('fine', 'Traffic fine'),
  ],
  holidays: [{ day: '2026-12-02', name: { en: 'National Day', ar: 'اليوم الوطني' } }],
  today: '2026-12-24',
};
const said = (code: Schema<'RuleCode'>, settings: Schema<'RuleSettings'>) => {
  const example = exampleOf({ code, severity: 'warn', settings }, known);
  if (!example) return null;
  const { title, text } = en.finding(example.finding, example.about);
  // Whatever the rule says, there is a whole sentence for it in Arabic too.
  expect(ar.finding(example.finding, example.about).title).not.toMatch(/undefined|…/);
  return `${title} ${text}`.trim();
};
const night = {
  categoryId: 'hotel',
  grade: null,
  per: 'night',
  limit: { amount: 80_000, currency: 'AED' },
} as const;

it('says for every rule what an employee would read, with the values of the rule', () => {
  expect(said('over_limit', { limits: [night] })).toBe(
    'AED 270.00 above your limit. Hotels may cost AED 800.00 per night, for 2 nights AED 1,600.00. This is AED 1,870.00.',
  );
  expect(said('receipt_missing', { above: { amount: 7_500, currency: 'AED' } })).toBe(
    'A receipt is missing. Above AED 75.00 one is needed.',
  );
  expect(said('category_blocked', { categoryIds: ['fine'] })).toMatch(/does not pay for fines/);
  expect(said('closed_day', { weekend: true, holidays: true, categoryIds: [] })).toMatch(
    /^Saturday 19 December is a weekend/,
  );
  expect(said('closed_day', { weekend: false, holidays: true, categoryIds: [] })).toMatch(
    /public holiday \(National Day\)/,
  );
  expect(said('too_old', { days: 60 })).toBe(
    'This receipt is 72 days old. We take them for 60 days.',
  );
  expect(said('duplicate_receipt', { days: 180 })).toMatch(/The same picture: Karak House/);
  expect(said('paid_by_card', { days: 1 })).toMatch(/AED 231\.00 on 23 Dec/);
  expect(said('split_purchase', { days: 2 })).toMatch(/^2 receipts from Karak House within 2 days/);
  expect(said('unusual_amount', { strictness: 35, minCount: 8 })).toBe(
    'Much more than usual. Your taxis cost about AED 42.00, this one AED 116.00.',
  );
});

it('has no example for a rule that can never speak', () => {
  expect(said('over_limit', { limits: [] })).toBeNull();
  expect(said('category_blocked', { categoryIds: [] })).toBeNull();
  expect(said('closed_day', { weekend: false, holidays: false, categoryIds: [] })).toBeNull();
});

it('finds the last Saturday on every day of the week', () => {
  for (let day = 20; day <= 26; day += 1) {
    const example = exampleOf(
      { code: 'closed_day', severity: 'inform', settings: { weekend: true } },
      { ...known, today: `2026-12-${day}` },
    );
    expect(example?.finding.details.day).toBe('2026-12-19');
  }
});
