import { alone as aloneHere, hold as holdHere, isHeld as isHeldHere } from './lockHere';

/** Several tabs of the browser share one storage. Its locks reach over all of them and end with the tab that holds them. */
const locks: LockManager | undefined = globalThis.navigator?.locks;
const full = (name: string) => `masroof.${name}`;

export async function alone<Result>(
  name: string,
  work: () => Promise<Result>,
  orNot = false,
): Promise<Result | null> {
  if (!locks) return aloneHere(name, work, orNot);
  return locks.request(full(name), { ifAvailable: orNot }, async (lock) => (lock ? work() : null));
}

export function hold(name: string): () => void {
  if (!locks) return holdHere(name);
  const end = new AbortController();
  let free = () => {};
  const until = new Promise<void>((resolve) => {
    free = resolve;
  });
  locks.request(full(name), { signal: end.signal }, () => until).catch(() => {});
  return () => {
    free();
    end.abort();
  };
}

export async function isHeld(name: string): Promise<boolean> {
  if (!locks) return isHeldHere(name);
  const { held = [] } = await locks.query();
  return held.some((lock) => lock.name === full(name));
}
