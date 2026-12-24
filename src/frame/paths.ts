import { type Href, router, usePathname } from 'expo-router';
import { Platform } from 'react-native';

import { inLanguage } from '@/i18n/address';
import { language } from '@/i18n/language';

/** On a phone the language is a setting, and the addresses are the same for both. Only the browser has /ar. */
const shown = Platform.OS === 'web' ? language : 'en';

/** '/claims/17' -> '/ar/claims/17' on Arabic pages. For addresses in links; whoever wants to move uses go(). */
export const to = (path: string): string => inLanguage(path, shown);

/** '/ar/claims/17' -> '/claims/17'. */
export const plain = (pathname: string): string => inLanguage(pathname, 'en');

/** Where we are, without the language: '/claims/17'. */
export const usePath = (): string => plain(usePathname());

export function go(path: string, how: 'push' | 'replace' = 'push'): void {
  router[how](to(path) as Href);
}

/** For Rows, Buttons and TextLinks that lead somewhere: `<Row {...link('/claims/17')} />` is a real link in the browser. */
export const link = (path: string) => ({ href: to(path), onPress: () => go(path) });

/** The pages on the way to this one, the present one last. */
let trail: string[] = [];

/** Called by the frame for every page that is shown. Going back takes the last step off the trail. */
export function follow(path: string): void {
  if (trail.at(-1) === path) return;
  if (trail.at(-2) === path) trail = trail.slice(0, -1);
  else trail = [...trail, path].slice(-30);
}

/**
 * The arrow in the head of a page. When the page came from there, it is a step back in the browser too, so the list is where it was
 * left; when somebody opened the address directly, it goes there.
 */
export function backTo(path: string): void {
  if (trail.at(-2) === path && router.canGoBack()) router.back();
  else go(path, 'replace');
}
