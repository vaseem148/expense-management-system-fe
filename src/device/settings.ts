import { create } from 'zustand';

import { setTheme, type Theme } from '@/design';

import { recall, remember } from './storage';

type Settings = {
  theme: Theme;
  /** Nothing slides or prints. */
  still: boolean;
};

const themes: readonly string[] = ['light', 'dark'];

/** What this device remembers about how the app looks. The browser reads the theme before the first paint (public/boot.js). */
export const useSettings = create<Settings>(() => {
  const theme = recall('theme');
  return {
    theme: theme && themes.includes(theme) ? (theme as Theme) : 'system',
    still: recall('still') === '1',
  };
});

export function chooseTheme(theme: Theme): void {
  remember('theme', theme === 'system' ? null : theme);
  useSettings.setState({ theme });
  setTheme(theme);
}

/** At the start: what is drawn (icons, torn edges) takes the theme that was chosen here, also when the device wishes another one. */
export const showTheme = () => setTheme(useSettings.getState().theme);

export function chooseStill(still: boolean): void {
  remember('still', still ? '1' : null);
  useSettings.setState({ still });
}
