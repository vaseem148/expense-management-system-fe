/** Only what the tests in a document need (src/test/web.tsx). */
declare module 'react-dom/client' {
  import type { ReactNode } from 'react';

  export type Root = { render(content: ReactNode): void; unmount(): void };
  export function createRoot(place: Element): Root;
}
