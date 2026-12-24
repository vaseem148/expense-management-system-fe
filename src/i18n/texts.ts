import { ar } from './ar';
import { en } from './en';
import { type Language, language } from './language';

export type Words = typeof en;

export const words: Record<Language, Words> = { en, ar };

/**
 * The words of the language that is shown: `t.nav.home`, `t.count.expenses(6)`, `t.money(sum)`, `t.finding(finding, about)`.
 * The language is fixed while a page is open; changing it opens the same page at its other address (or restarts the phone app).
 */
export const t: Words = words[language];
