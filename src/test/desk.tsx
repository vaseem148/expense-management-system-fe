import '@/design/testing';

import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, act } from 'react';

import { setLastAnswer } from '@/api/carry';
import { createQueries } from '@/api/queries';
import { useSession } from '@/api/session';
import type { Me, Role } from '@/api/types';
import { DesignProvider, Toasts } from '@/design';

import { fakeApi } from './fakeApi';
import { show } from './web';

// The first page of a file waits until everything it is made of is translated.
jest.setTimeout(30_000);

// The document of the tests shows no pictures.
URL.createObjectURL ??= () => 'blob:picture';
URL.revokeObjectURL ??= () => {};

type Replies = NonNullable<Parameters<typeof fakeApi>[0]>['replies'];

/** The document of the tests has no size of its own; these pages are built for wide screens first. */
export function screenOf(width: number): void {
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    value: width,
  });
  window.dispatchEvent(new Event('resize'));
}

/** Shows a page to somebody of this role, with the examples of the contract behind it. For *.web.test.tsx. */
export async function openPage(content: ReactNode, role: Role, replies: Replies = {}) {
  const server = fakeApi({ role, replies }).install();
  const me = (await (await fetch('http://localhost/api/me')).json()) as Me;
  setLastAnswer(Date.now());
  // The page of the test before may still be there and hear it.
  await act(async () => useSession.setState({ phase: 'in', me }));
  await show(
    <QueryClientProvider client={createQueries()}>
      <DesignProvider still>
        <Toasts>{content}</Toasts>
      </DesignProvider>
    </QueryClientProvider>,
  );
  return server;
}

/** The example of the contract for this address, to change one thing in it. */
export async function example<Body>(
  path: string,
  role: Role = 'finance',
  method = 'GET',
): Promise<Body> {
  const answer = await fakeApi({ role }).answer(
    new Request(`http://localhost/api${path}`, { method }),
  );
  return (await answer.json()) as Body;
}

const nameOf = (element: Element): string =>
  (element.getAttribute('aria-label') ?? element.textContent ?? '').trim();

/** Finds things as a person does: by what they are and what they say. The one that lies on top is meant. */
export function find(role: string, name: string | RegExp): HTMLElement | undefined {
  const tag = role === 'button' ? ', button' : role === 'textbox' ? ', input, textarea' : '';
  return [...document.querySelectorAll<HTMLElement>(`[role="${role}"]${tag}`)].findLast((one) =>
    typeof name === 'string' ? nameOf(one) === name : name.test(nameOf(one)),
  );
}

export async function pressOn(role: string, name: string | RegExp): Promise<void> {
  const element = find(role, name);
  if (!element) throw new Error(`There is no ${role} ${name} in: ${document.body.textContent}`);
  await act(async () => element.click());
}

export async function write(name: string | RegExp, text: string): Promise<void> {
  const field = find('textbox', name) as HTMLInputElement | undefined;
  if (!field) throw new Error(`There is no field ${name}`);
  const kind = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  await act(async () => {
    Object.getOwnPropertyDescriptor(kind.prototype, 'value')!.set!.call(field, text);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

export const seen = (text: string | RegExp): boolean =>
  typeof text === 'string'
    ? (document.body.textContent ?? '').includes(text)
    : text.test(document.body.textContent ?? '');

/** Waits until something is so. Five seconds, because this computer may be busy. */
export async function until(so: () => boolean, what = so.toString()): Promise<void> {
  const end = Date.now() + 5_000;
  while (!so()) {
    if (Date.now() > end) throw new Error(`Waited for ${what} in: ${document.body.textContent}`);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
  }
}
