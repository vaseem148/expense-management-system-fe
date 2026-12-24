import type { Language } from './language';

/** In the browser the address decides: /ar is Arabic, everything else is English. Browser language and cookies are ignored. */
export function languageOf(pathname: string): Language {
  return /^\/ar(\/|$)/.test(pathname) ? 'ar' : 'en';
}

/** The same page in a language: "/claims/17" is "/ar/claims/17" in Arabic, and the other way round. */
export function inLanguage(path: string, language: Language): string {
  const plain = path.replace(/^\/ar(?=\/|\?|#|$)/, '') || '/';
  if (language === 'en') return plain.startsWith('/') ? plain : `/${plain}`;
  return plain === '/' ? '/ar' : `/ar${plain.startsWith('/?') ? plain.slice(1) : plain}`;
}
