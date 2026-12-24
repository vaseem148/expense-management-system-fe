/** Work that must not happen twice at the same time waits for its turn: inside of one app or one tab. */
const queues = new Map<string, Promise<unknown>>();

/**
 * Runs `work` when nobody else does something under this name. With `orNot` it does not wait: when the name is taken it gives up
 * and answers null.
 */
export async function alone<Result>(
  name: string,
  work: () => Promise<Result>,
  orNot = false,
): Promise<Result | null> {
  const before = queues.get(name);
  if (before && orNot) return null;
  const mine = (before ?? Promise.resolve()).then(work, work);
  const done = mine.catch(() => {});
  queues.set(name, done);
  void done.then(() => {
    if (queues.get(name) === done) queues.delete(name);
  });
  return mine;
}

const held = new Set<string>();

/** Holds a name until the answer is called: "this page is open". */
export function hold(name: string): () => void {
  held.add(name);
  return () => held.delete(name);
}

export const isHeld = (name: string): Promise<boolean> => Promise.resolve(held.has(name));
