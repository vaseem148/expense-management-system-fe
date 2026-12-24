/** Digits behind the point. Everything that is not listed has two. */
const digits: Record<string, number> = {
  BHD: 3,
  IQD: 3,
  JOD: 3,
  JPY: 0,
  KRW: 0,
  KWD: 3,
  OMR: 3,
  TND: 3,
};

export function decimalsOf(currency: string): number {
  return digits[currency] ?? 2;
}

/** 124000, "AED" -> "1,240.00". The amount is a whole number of the smallest unit. */
export function formatAmount(amount: number, currency = 'AED'): string {
  const places = decimalsOf(currency);
  const whole = Math.abs(Math.trunc(amount))
    .toString()
    .padStart(places + 1, '0');
  const cut = whole.length - places;
  const front = whole.slice(0, cut).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${amount < 0 ? '\u2212' : ''}${front}${places ? `.${whole.slice(cut)}` : ''}`;
}

/** For a screen reader: "1,240.00 UAE dirhams", in the language of the page. */
export function speakAmount(amount: number, currency: string, language: 'en' | 'ar'): string {
  try {
    return new Intl.NumberFormat(language === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', {
      style: 'currency',
      currency,
      currencyDisplay: 'name',
    }).format(amount / 10 ** decimalsOf(currency));
  } catch {
    return `${formatAmount(amount, currency)} ${currency}`;
  }
}

const arabicDigits = '٠١٢٣٤٥٦٧٨٩';

/**
 * What people type -> the smallest unit, or null when it is not an amount. "1,240.5", "1240,50", "1.240,50" and "١٢٤٠٫٥"
 * are all understood; three digits after the only separator are thousands ("1,240"), because nobody types a third decimal of a
 * dirham.
 */
export function parseAmount(text: string, currency = 'AED'): number | null {
  const places = decimalsOf(currency);
  const plain = text
    .replace(/[٠-٩]/g, (digit) => String(arabicDigits.indexOf(digit)))
    .replace(/٫/g, '.')
    .replace(/[٬\s\u00a0']/g, '');
  if (!/^\d[\d.,]*$/.test(plain)) return null;
  const last = Math.max(plain.lastIndexOf('.'), plain.lastIndexOf(','));
  let front = plain;
  let back = '';
  if (last >= 0) {
    const mark = plain[last]!;
    const after = plain.slice(last + 1);
    const only = plain.indexOf('.') < 0 || plain.indexOf(',') < 0;
    const repeated = plain.split(mark).length > 2;
    const thousands = only && (repeated || (after.length === 3 && (places < 3 || mark === ',')));
    if (!thousands) {
      front = plain.slice(0, last);
      back = after;
    }
  }
  front = front.replace(/[.,]/g, '');
  if (back.length > places || !/^\d*$/.test(back) || front.length > 10) return null;
  return Number(front || '0') * 10 ** places + Number(back.padEnd(places, '0') || '0');
}
