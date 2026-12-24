import type { Language } from './language';

export type PluralForm = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/**
 * Which form a whole number asks for, after the plural rules of Unicode: English has two, Arabic six. Written out here because
 * the JavaScript engine of the phone app has no Intl.PluralRules; a test holds it against the one of Node.
 */
export function pluralForm(count: number, language: Language): PluralForm {
  if (language === 'en') return count === 1 ? 'one' : 'other';
  if (count === 0) return 'zero';
  if (count === 1) return 'one';
  if (count === 2) return 'two';
  const rest = count % 100;
  if (rest >= 3 && rest <= 10) return 'few';
  return rest >= 11 ? 'many' : 'other';
}

/** 1204 -> "1,204". Digits are 0 to 9 in both languages, as on bank statements here. */
export const formatNumber = (value: number): string =>
  String(value).replace(/\B(?=(\d{3})+$)/g, ',');

const fill = (form: string, count: number) => form.replace('#', formatNumber(count));

/** English: counted({ one: '# expense', other: '# expenses' })(6) -> "6 expenses". */
export const counted =
  (forms: { zero?: string; one: string; other: string }) =>
  (count: number): string =>
    fill(count === 0 && forms.zero ? forms.zero : forms[count === 1 ? 'one' : 'other'], count);

/** Arabic: the compiler asks for all six forms. */
export const countedArabic =
  (forms: Record<PluralForm, string>) =>
  (count: number): string =>
    fill(forms[pluralForm(count, 'ar')], count);
