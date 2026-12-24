import { Stack, useIsFocused } from 'expo-router';
import { type ReactNode, use } from 'react';

import { ShownContext } from '@/api/useApi';

import { HiddenContext } from './hidden';

/** On a phone pages lie on each other, with the gestures and movements of the system. The ones below do not ask the server. */
export function Pages() {
  return (
    <Stack
      screenOptions={{ headerShown: false }}
      screenLayout={({ children }) => <Shown>{children}</Shown>}
    />
  );
}

function Shown({ children }: { children: ReactNode }) {
  const focused = useIsFocused();
  if (use(HiddenContext)) return null;
  return <ShownContext.Provider value={focused}>{children}</ShownContext.Provider>;
}
