import type { Category, Finding, Schema } from '@/api/types';
import { addDays, toDate } from '@/design/dates';
import type { FindingAbout } from '@/i18n/en/sentences';

type Rule = Schema<'Rule'>;
type Known = {
  categories: readonly Category[];
  holidays: readonly Schema<'Holiday'>[];
  today: string;
};

const aed = (amount: number) => ({ amount, currency: 'AED' });
/** Above a limit by about a sixth, in whole ten dirhams, so that the sentence is easy to read. */
const above = (limit: number) => limit + Math.max(1_000, Math.round(limit / 6_000) * 1_000);

/** The last Saturday before today. */
const lastSaturday = (today: string) => addDays(today, -((toDate(today).getUTCDay() + 1) % 7 || 7));

/**
 * What an employee would read when this rule speaks, with the values that the rule has now. Shops and sums are made up. Null when the
 * rule can never speak as it is set.
 */
export function exampleOf(
  { code, severity, settings }: Pick<Rule, 'code' | 'severity' | 'settings'>,
  { categories, holidays, today }: Known,
): { finding: Finding; about: FindingAbout } | null {
  const named = (test: (one: Category) => boolean) => categories.find(test) ?? null;
  const byId = (id: string | undefined) => named((one) => one.id === id);
  const say = (details: Finding['details'], about: FindingAbout = {}) => ({
    finding: { code, severity, details },
    about,
  });
  switch (code) {
    case 'over_limit': {
      const first = settings.limits?.[0];
      if (!first) return null;
      const each = first.limit.amount;
      const units = first.per === 'night' || first.per === 'person' ? 2 : 1;
      const amount = above(each * units);
      return say(
        {
          per: first.per,
          units,
          limitEach: aed(each),
          limit: aed(each * units),
          amount: aed(amount),
          over: aed(amount - each * units),
        },
        { category: byId(first.categoryId) },
      );
    }
    case 'receipt_missing': {
      const limit = settings.above;
      return limit ? say({ limit, amount: aed(above(limit.amount)) }) : null;
    }
    case 'category_blocked': {
      const category = byId(settings.categoryIds?.[0]);
      return category ? say({ categoryId: category.id }, { category }) : null;
    }
    case 'closed_day': {
      if (settings.weekend) return say({ day: lastSaturday(today), weekday: 6 });
      const holiday = settings.holidays
        ? (holidays.findLast(({ day }) => day <= today) ?? holidays[0])
        : undefined;
      return holiday ? say({ day: holiday.day, holiday: holiday.name }) : null;
    }
    case 'too_old': {
      const maxDays = settings.days ?? 1;
      const days = maxDays + 12;
      return say({ maxDays, days, day: addDays(today, -days) });
    }
    case 'duplicate_receipt':
      return say({
        basis: 'same_picture',
        other: {
          expenseId: '',
          merchant: 'Karak House',
          spentOn: addDays(today, -Math.min(9, settings.days ?? 9)),
          amount: aed(18_600),
          claimNumber: null,
        },
      });
    case 'paid_by_card':
      return say({ amount: aed(23_100), day: addDays(today, -Math.min(2, settings.days ?? 2)) });
    case 'split_purchase':
      return say(
        { count: 2, days: settings.days ?? 1, limit: aed(60_000), total: aed(78_000) },
        { merchant: 'Karak House' },
      );
    case 'unusual_amount': {
      const usual = 4_200;
      const strict = (settings.strictness ?? 35) / 10;
      return say(
        {
          basis: 'person',
          usual: aed(usual),
          amount: aed(Math.ceil((usual * (1 + strict / 2)) / 100) * 100),
          count: settings.minCount ?? 8,
        },
        { category: named((one) => one.code === 'taxi') },
      );
    }
  }
}
