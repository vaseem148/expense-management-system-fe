import { formatDay, toDate } from '@/design/dates';
import { decimalsOf, formatAmount } from '@/design/money';

import type { Language } from './language';
import { formatNumber } from './plural';

export type Money = { amount: number; currency: string };
/** Names come from the API in both languages. */
export type LocalText = { en: string; ar: string };

/** Dubai is four hours ahead of UTC all year round, so no time zone of the device is needed. */
const ahead = 4 * 60 * 60 * 1000;
const inDubai = (moment: string | number) =>
  new Date(new Date(moment).getTime() + ahead).toISOString();

/** The day in Dubai at this moment: "2026-12-24". */
export const dayInDubai = (moment: string | number): string => inDubai(moment).slice(0, 10);
export const today = (): string => dayInDubai(Date.now());
/** 0 to 23, for the greeting. */
export const hourInDubai = (moment: string | number = Date.now()): number =>
  Number(inDubai(moment).slice(11, 13));

const daysBetween = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);

const arabicLetters = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/;

/** How currencies are called inside of an Arabic sentence; the others keep their code. */
const arabicCurrencies: Record<string, string> = {
  AED: 'درهم',
  USD: 'دولار',
  EUR: 'يورو',
  GBP: 'جنيه إسترليني',
  SAR: 'ريال سعودي',
  KWD: 'دينار كويتي',
  JPY: 'ين',
};

const quarters = ['الأول', 'الثاني', 'الثالث', 'الرابع'];

/** Everything that is written differently in the two languages: money, days, times, names, lists. */
export function formatsOf(language: Language) {
  const arabic = language === 'ar';

  /**
   * A name in the other script keeps its own direction inside of a sentence: "Karak House" on an Arabic page, "بقالة النور" on
   * an English one. Text in the script of the page stays as it is.
   */
  const safe = (text: string): string =>
    (arabic ? /[A-Za-z0-9]/ : arabicLetters).test(text) ? `\u2068${text}\u2069` : text;

  const withCurrency = (figure: string, currency: string) => {
    if (!arabic) return `${currency} ${figure}`;
    // A minus in front of a figure would jump to its other side.
    const upright = figure.startsWith('\u2212') ? `\u2066${figure}\u2069` : figure;
    return `${upright} ${arabicCurrencies[currency] ?? safe(currency)}`;
  };

  /** In a sentence: "AED 1,240.00", "1,240.00 درهم". Figures on strips and in tables are drawn by <Money>. */
  const money = ({ amount, currency }: Money): string =>
    withCurrency(formatAmount(amount, currency), currency);

  /** Without decimals, for what is an estimate or a comparison: "AED 251,000". */
  const roughly = ({ amount, currency }: Money): string => {
    const whole = Math.round(amount / 10 ** decimalsOf(currency));
    return withCurrency(`${whole < 0 ? '\u2212' : ''}${formatNumber(Math.abs(whole))}`, currency);
  };

  /** "21 Dec", in another year "21 Dec 2025". */
  const day = (value: string, now = today()): string =>
    `${formatDay(value, language)}${value.slice(0, 4) === now.slice(0, 4) ? '' : ` ${value.slice(0, 4)}`}`;

  /** "December 2026". */
  const month = (value: string): string => formatDay(`${value.slice(0, 7)}-01`, language, 'month');
  /** "December". */
  const monthName = (value: string): string => month(value).replace(/\s*\d+$/, '');
  /** "28 December 2026". */
  const longDay = (value: string): string => `${Number(value.slice(8))} ${month(value)}`;
  const weekday = (value: string): string => formatDay(value, language, 'weekday');
  /** "Saturday 19 December". */
  const fullDay = (value: string): string =>
    `${weekday(value)} ${Number(value.slice(8))} ${monthName(value)}`;

  /** "Today", "Yesterday", "Tuesday", and after a week the date. */
  const nearDay = (value: string, now = today()): string => {
    const ago = daysBetween(value, now);
    if (ago === 0) return arabic ? 'اليوم' : 'Today';
    if (ago === 1) return arabic ? 'أمس' : 'Yesterday';
    return ago > 1 && ago < 7 ? weekday(value) : day(value, now);
  };

  /** The same in the middle of a sentence: "today", "yesterday", but "Tuesday". */
  const nearDayInside = (value: string, now = today()): string =>
    nearDay(value, now).replace(/^(Today|Yesterday)$/, (word) => word.toLowerCase());

  /** "2 to 9 Dec", "28 Nov to 3 Dec", "28 Dec 2025 to 3 Jan". */
  const range = (from: string, to: string, now = today()): string => {
    if (from === to) return day(from, now);
    const sameYear = from.slice(0, 4) === to.slice(0, 4);
    const sameMonth = from.slice(0, 7) === to.slice(0, 7);
    const first = sameMonth
      ? String(Number(from.slice(8)))
      : sameYear
        ? formatDay(from, language)
        : day(from, now);
    return arabic ? `من ${first} إلى ${day(to, now)}` : `${first} to ${day(to, now)}`;
  };

  /** "14:05" in Dubai. */
  const time = (moment: string | number): string => inDubai(moment).slice(11, 16);
  /** "Today, 14:05", "21 Dec, 14:05". */
  const when = (moment: string | number, now = today()): string =>
    `${nearDay(dayInDubai(moment), now)}${arabic ? '،' : ','} ${time(moment)}`;

  /** "2026-Q4" -> "Q4 2026", "الربع الرابع 2026". */
  const quarter = (value: string): string =>
    arabic
      ? `الربع ${quarters[Number(value.slice(6)) - 1]} ${value.slice(0, 4)}`
      : `${value.slice(5)} ${value.slice(0, 4)}`;

  /** The day in Dubai of a moment, for the functions above. */
  const dayOf = (moment: string | number): string => dayInDubai(moment);

  const pick = (text: LocalText): string => text[language];
  /** "Omar Haddad" -> "Omar". A few Arabic first names have two words. */
  const firstName = (name: LocalText): string => {
    const words = pick(name).split(' ');
    return words.slice(0, arabic && /^(عبد|أبو|أم)$/.test(words[0] ?? '') ? 2 : 1).join(' ');
  };

  /** "the shop, the category and the date". */
  const list = (items: string[]): string => {
    if (arabic) return items.join(' و');
    return items.length < 2
      ? items.join('')
      : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
  };

  /** Titles and shops inside of a sentence stand in quotes. */
  const quote = (text: string): string => (arabic ? `«${safe(text)}»` : `“${safe(text)}”`);

  /** 10485760 -> "10 MB". */
  const megabytes = (bytes: number): string => {
    const size = Math.max(1, Math.round(bytes / 1_048_576));
    return arabic ? `${size} ميغابايت` : `${size} MB`;
  };

  return {
    language,
    safe,
    money,
    roughly,
    number: formatNumber,
    percent: (value: number) => `${value}%`,
    day,
    month,
    monthName,
    longDay,
    fullDay,
    weekday,
    nearDay,
    nearDayInside,
    range,
    time,
    when,
    dayOf,
    quarter,
    pick,
    firstName,
    list,
    quote,
    megabytes,
  };
}

export type Formats = ReturnType<typeof formatsOf>;
