import { Navigator, Slot } from 'expo-router';
import { use } from 'react';

import { HiddenContext } from './hidden';

/** In a browser there is one page at a time, and the browser keeps the way back. */
export function Pages() {
  const hidden = use(HiddenContext);
  return <Navigator>{hidden ? null : <Slot />}</Navigator>;
}
