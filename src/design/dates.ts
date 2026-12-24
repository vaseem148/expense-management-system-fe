export type Language = 'en' | 'ar';

const locale = (language: Language) => (language === 'ar' ? 'ar-AE-u-nu-latn-ca-gregory' : 'en-GB');

/** Days are "2026-12-24" everywhere. They are read as a day in UTC, so no time zone can move them. */
export const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
export const toDay = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(day: string, count: number): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toDay(date);
}

export function formatDay(
  day: string,
  language: Language,
  style: 'short' | 'long' | 'month' | 'weekday' = 'short',
): string {
  const options: Record<typeof style, Intl.DateTimeFormatOptions> = {
    short: { day: 'numeric', month: 'short' },
    long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
    month: { month: 'long', year: 'numeric' },
    weekday: { weekday: 'long' },
  };
  return new Intl.DateTimeFormat(locale(language), { ...options[style], timeZone: 'UTC' }).format(
    toDate(day),
  );
}

/** Monday first: "Mon", "Tue" ... for the head of the little calendar. */
export function weekdayNames(language: Language): string[] {
  return Array.from({ length: 7 }, (_, at) =>
    new Intl.DateTimeFormat(locale(language), { weekday: 'short', timeZone: 'UTC' }).format(
      new Date(Date.UTC(2026, 11, 21 + at)),
    ),
  );
}

/** The weeks of a month, Monday first, with empty places before the first and after the last day. */
export function weeksOf(month: string): (string | null)[][] {
  const first = toDate(`${month}-01`);
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, at) => `${month}-${String(at + 1).padStart(2, '0')}`),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, at) => cells.slice(at * 7, at * 7 + 7));
}

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** "24.12.2026", "24/12", "24 Dec", "2026-12-24" -> "2026-12-24". Without a year: the last such day that is not after today. */
export function parseDay(text: string, today: string): string | null {
  const plain = text
    .trim()
    .toLowerCase()
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  let year: number | undefined;
  let month: number;
  let day: number;
  const iso = plain.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const numbers = plain.match(/^(\d{1,2})[./\-\s](\d{1,2})(?:[./\-\s](\d{2}|\d{4}))?\.?$/);
  const named = plain.match(/^(\d{1,2})\.?\s*([a-z]{3})[a-z]*\.?(?:\s+(\d{2}|\d{4}))?$/);
  if (iso) {
    [year, month, day] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  } else if (numbers) {
    [day, month] = [Number(numbers[1]), Number(numbers[2])];
    if (numbers[3]) year = Number(numbers[3]);
  } else if (named && months.includes(named[2]!)) {
    [day, month] = [Number(named[1]), months.indexOf(named[2]!) + 1];
    if (named[3]) year = Number(named[3]);
  } else {
    return null;
  }
  if (year !== undefined && year < 100) year += 2000;
  const build = (of: number) => {
    const date = new Date(Date.UTC(of, month - 1, day));
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? toDay(date) : null;
  };
  if (year !== undefined) return build(year);
  const now = Number(today.slice(0, 4));
  const here = build(now);
  return here && here <= today ? here : (build(now - 1) ?? here);
}
