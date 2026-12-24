import { useFonts } from 'expo-font';
import { colorScheme, useColorScheme } from 'nativewind';
import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { I18nManager, Platform, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import type { Language } from './dates';
import { type Colors, palette, railFrom, wideFrom } from './tokens';

type Design = {
  language: Language;
  dir: 'ltr' | 'rtl';
  /** Nothing moves: the system says so, or the switch in the settings. */
  still: boolean;
};

const DesignContext = createContext<Design>({ language: 'en', dir: 'ltr', still: false });

export const fonts = {
  'Cairo-400': require('../../assets/fonts/Cairo_400Regular.ttf'),
  'Cairo-500': require('../../assets/fonts/Cairo_500Medium.ttf'),
  'Cairo-600': require('../../assets/fonts/Cairo_600SemiBold.ttf'),
  'Cairo-700': require('../../assets/fonts/Cairo_700Bold.ttf'),
  'Cairo-900': require('../../assets/fonts/Cairo_900Black.ttf'),
  'Azeret-500': require('../../assets/fonts/AzeretMono_500Medium.ttf'),
  'Azeret-600': require('../../assets/fonts/AzeretMono_600SemiBold.ttf'),
  'Azeret-700': require('../../assets/fonts/AzeretMono_700Bold.ttf'),
} as const;

/** True as soon as text can be drawn in our own type (also when the files cannot be loaded: then the system's type is used). */
export function useDesignFonts(): boolean {
  const [loaded, error] = useFonts(fonts);
  return loaded || error != null;
}

/**
 * Stands once around the whole app. `language` comes from the address (web) or the settings (phone); `still` is the wish for
 * less motion from the settings, the wish of the system is asked here.
 */
export function DesignProvider({
  language = 'en',
  still = false,
  children,
}: {
  language?: Language;
  still?: boolean;
  children: ReactNode;
}) {
  const system = useReducedMotion();
  const value = useMemo<Design>(
    () => ({ language, dir: language === 'ar' ? 'rtl' : 'ltr', still: still || system }),
    [language, still, system],
  );
  // The attribute tells react-native-web which side "start" is; the one of <html> alone does not reach it.
  return (
    <DesignContext.Provider value={value}>
      {Platform.OS === 'web' ? (
        <View {...webDir(value.dir)} style={{ flex: 1 }}>
          {children}
        </View>
      ) : (
        children
      )}
    </DesignContext.Provider>
  );
}

export const useDesign = () => useContext(DesignContext);
export const useReduceMotion = () => useDesign().still;

/** A page in the other direction. Only the gallery needs it: the app itself has one direction. */
export function DirectionScope({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}) {
  const outer = useDesign();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const value = useMemo<Design>(() => ({ ...outer, language, dir }), [outer, language, dir]);
  return (
    <DesignContext.Provider value={value}>
      <View {...webDir(dir)} style={{ flex: 1, direction: dir }}>
        {children}
      </View>
    </DesignContext.Provider>
  );
}

/** React Native has the direction as a style, the browser as an attribute. */
export function webDir(dir: 'ltr' | 'rtl'): object {
  return Platform.OS === 'web' ? { dir } : {};
}

export type Theme = 'light' | 'dark' | 'system';

/** Changes the theme at once. Whoever calls it stores the wish (web: localStorage "masroof.theme", read by public/boot.js). */
export function setTheme(theme: Theme) {
  if (Platform.OS !== 'web') {
    colorScheme.set(theme);
    return;
  }
  const dark =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : theme === 'dark';
  colorScheme.set(dark ? 'dark' : 'light');
}

export function useDark(): boolean {
  return useColorScheme().colorScheme === 'dark';
}

/** For everything that is drawn: icons, charts, torn edges. Classes (`bg-paper`) are for the rest. */
export function useColors(): Colors {
  return useDark() ? palette.dark : palette.light;
}

export function useScreen() {
  const { width } = useWindowDimensions();
  return { width, wide: width >= wideFrom, fullRail: width >= railFrom };
}

/** The direction in which the phone itself draws. In the browser the page has its own. */
export const systemDir = I18nManager.getConstants().isRTL ? 'rtl' : 'ltr';
