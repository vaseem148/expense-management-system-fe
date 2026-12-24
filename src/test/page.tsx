import '@/design/testing';

import { QueryClientProvider } from '@tanstack/react-query';
import { act, type ReactNode } from 'react';

import { connectQueries, createQueries } from '@/api/queries';
import { useSession } from '@/api/session';
import type { Me } from '@/api/types';
import { DesignProvider, Toasts } from '@/design';

import { clear, show } from './web';

// The first page of a file waits until everything it is made of is translated.
jest.setTimeout(30_000);

let disconnect: (() => void) | null = null;

/**
 * Draws a page as the app does, for somebody who is signed in (`me`) or not, against the server that the test has installed (fakeApi or
 * answerWith). For *.web.test.tsx. What it gives back finds things as a person does: by what is written on them.
 */
export async function showPage(content: ReactNode, me: Me | null = null) {
  await clear();
  disconnect?.();
  useSession.setState({ phase: me ? 'in' : 'out', me, opening: null });
  const queries = createQueries();
  disconnect = connectQueries(queries);
  await show(
    <QueryClientProvider client={queries}>
      <DesignProvider still>
        <Toasts>{me ? <Behind>{content}</Behind> : content}</Toasts>
      </DesignProvider>
    </QueryClientProvider>,
  );
  return screen;
}

/** As the frame of the app does it: whoever signs out does not see the page any more. */
function Behind({ children }: { children: ReactNode }) {
  return useSession((session) => session.me) ? children : null;
}

const nameOf = (element: Element) =>
  (element.getAttribute('aria-label') ?? element.textContent ?? '').trim();

function find(name: string, kind: string): HTMLElement {
  const found = [...document.querySelectorAll<HTMLElement>(kind)].filter(
    (element) => nameOf(element) === name,
  );
  if (found.length !== 1) throw new Error(`${found.length} times "${name}" (${kind})`);
  return found[0]!;
}

const pressable = 'button, a, [role=button], [role=link], [role=radio], [role=switch]';

const screen = {
  text: () => document.body.textContent ?? '',
  has: (name: string, kind = pressable) =>
    [...document.querySelectorAll(kind)].some((element) => nameOf(element) === name),
  button: (name: string) => find(name, pressable),
  field: (name: string) => find(name, 'input, textarea') as HTMLInputElement,
  press: (name: string) => act(async () => find(name, pressable).click()),
  async write(name: string, value: string) {
    const field = find(name, 'input, textarea') as HTMLInputElement;
    await act(async () => {
      field.focus();
      // React hears a change only when the value is set the way a browser does it.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
  },
  /** Waits for something that an answer of the server brings. A busy computer gets five seconds. */
  async until(ready: () => boolean): Promise<void> {
    for (const end = Date.now() + 5_000; !ready();) {
      if (Date.now() > end) throw new Error(`Nothing came. The page says: ${screen.text()}`);
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    }
  },
};
