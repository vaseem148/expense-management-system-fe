import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;

/** Draws something into the document of a *.web.test.tsx. The one before is taken away. */
export async function show(content: ReactNode): Promise<HTMLElement> {
  await clear();
  const place = document.createElement('div');
  document.body.append(place);
  root = createRoot(place);
  await act(async () => root!.render(content));
  return place;
}

export async function clear(): Promise<void> {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = '';
}

export const press = (key: string, on: EventTarget = document.body, more: KeyboardEventInit = {}) =>
  act(async () => {
    on.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }),
    );
  });
