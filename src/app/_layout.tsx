import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useLayoutEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { connectQueries, createQueries } from '@/api/queries';
import { startSession } from '@/api/session';
import { DesignProvider, Toasts, useDesignFonts } from '@/design';
import { showTheme, useSettings } from '@/device/settings';
import { keepApp } from '@/device/shelf';
import { AppFrame } from '@/frame/AppFrame';
import { Pages } from '@/frame/Pages';
import { language } from '@/i18n/language';
import { startOutbox } from '@/outbox/outbox';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [queries] = useState(createQueries);
  const still = useSettings((settings) => settings.still);
  const ready = useReady();
  useEffect(() => connectQueries(queries), [queries]);
  useEffect(startSession, []);
  useEffect(() => startOutbox(queries), [queries]);
  useLayoutEffect(() => {
    if (ready) showTheme();
  }, [ready]);
  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync();
    keepApp();
  }, [ready]);
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queries}>
        <DesignProvider language={language} still={still}>
          <StatusBar style="auto" />
          <Toasts>
            <AppFrame>
              <Pages />
            </AppFrame>
          </Toasts>
        </DesignProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

/** Text appears in our own type at once. On a slow line it does not wait for that longer than two seconds. */
function useReady(): boolean {
  const fonts = useDesignFonts();
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 2_000);
    return () => clearTimeout(timer);
  }, []);
  return fonts || late;
}
