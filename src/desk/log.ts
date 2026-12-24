import type { Schema } from '@/api/types';

import { dayInDubai } from './batch';

type Activity = Schema<'Activity'>;

export type DayOfLog = { day: string; items: Activity[] };

/** Days as headings, newest first, the lines in the order in which they came. */
export function byDay(items: readonly Activity[]): DayOfLog[] {
  const days: DayOfLog[] = [];
  for (const item of items) {
    const day = dayInDubai(item.at);
    const last = days[days.length - 1];
    if (last?.day === day) last.items.push(item);
    else days.push({ day, items: [item] });
  }
  return days;
}

/** Pages overlap when something new came in between: the same line is shown once. */
export function joined(pages: readonly (readonly Activity[])[]): Activity[] {
  const seen = new Set<string>();
  return pages.flat().filter((item) => !seen.has(item.id) && seen.add(item.id));
}

/** The page behind a line of the log. */
export function pathOf(link: Activity['link']): string | null {
  switch (link?.kind) {
    case 'claim':
      return `/claims/${link.id}`;
    case 'expense':
      return `/expenses/${link.id}`;
    case 'payment':
      return `/payments/${link.id}`;
    case 'transaction':
      return '/cards';
    case 'department':
      return `/budgets/${link.id}`;
    case 'person':
      return '/people';
    case 'rule':
      return '/rules';
    default:
      return null;
  }
}
