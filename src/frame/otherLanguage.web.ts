import { inLanguage } from '@/i18n/address';
import { language } from '@/i18n/language';

/** The same page under the other address. The page loads again: boot.js then sets language and direction before the first paint. */
export async function otherLanguage(): Promise<void> {
  const { pathname, search } = window.location;
  window.location.assign(`${inLanguage(pathname, language === 'ar' ? 'en' : 'ar')}${search}`);
}
