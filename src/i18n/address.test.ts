import { inLanguage, languageOf } from './address';

it.each([
  ['/', 'en'],
  ['/claims/17', 'en'],
  ['/archive', 'en'],
  ['/ar', 'ar'],
  ['/ar/claims/17', 'ar'],
])('%s is shown in %s', (path, expected) => {
  expect(languageOf(path)).toBe(expected);
});

it.each([
  ['/', '/ar'],
  ['/claims/17', '/ar/claims/17'],
  ['/archive', '/ar/archive'],
  ['/expenses?q=ar', '/ar/expenses?q=ar'],
])('%s and %s are one page in two languages', (english, arabic) => {
  expect(inLanguage(english, 'ar')).toBe(arabic);
  expect(inLanguage(arabic, 'en')).toBe(english);
  expect(inLanguage(english, 'en')).toBe(english);
  expect(inLanguage(arabic, 'ar')).toBe(arabic);
});
