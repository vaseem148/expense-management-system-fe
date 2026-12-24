import { create } from 'zustand';

import { asProblem, type Problem } from '@/api/problem';
import { onSignOut } from '@/api/session';
import { newId } from '@/device/ids';

import { HeldBack } from './heldBack';

/** One thing that a job decides about, as the person saw it. */
type Mark = { id: string; version: number };
export type Made<Job> = {
  job: Job;
  version: number;
  key: string;
  /** When the server took it, null as long as it does not have it. */
  answered: number | null;
};

type State<Job> = {
  /** What was decided here, by the id of the thing. The server may not know it yet. */
  made: ReadonlyMap<string, Made<Job>>;
  /** Jobs that nobody answered, although we asked several times. */
  stuck: number;
};

/** What a person hears long after the page has gone on, and when everything is to be read again. */
type Listener = { tell: (text: string) => void; answered: () => void };

type Options<Job> = {
  marks: (job: Job) => readonly Mark[];
  /** Sends it and says what the server did not take: the ids of those things, and the sentence for the person. */
  send: (job: Job, key: string) => Promise<Refused | null>;
  /** The server said no to all of it. */
  whyNot: (job: Job, problem: Problem) => Promise<string>;
};
export type Refused = { ids: readonly string[]; text: string };

/**
 * Decisions that can be taken back for a few seconds (see HeldBack), and what the pages have to know about them meanwhile: they
 * disappear from the lists at once, and come back when the server does not take them.
 */
export function resting<Job>({ marks, send, whyNot }: Options<Job>) {
  const use = create<State<Job>>(() => ({ made: new Map(), stuck: 0 }));
  const listeners = new Set<Listener>();
  const forget = (which: (made: Made<Job>, id: string) => boolean) =>
    use.setState(({ made }) => ({
      made: new Map([...made].filter(([id, one]) => !which(one, id))),
    }));
  const tell = (text: string) => listeners.forEach((listener) => listener.tell(text));

  const held = new HeldBack<Job>({
    newKey: newId,
    async send(job, key) {
      try {
        const refused = await send(job, key);
        if (refused) {
          forget((_, id) => refused.ids.includes(id));
          tell(refused.text);
        }
        use.setState(({ made }) => ({
          made: new Map(
            [...made].map(([id, one]) => [
              id,
              one.key === key ? { ...one, answered: Date.now() } : one,
            ]),
          ),
        }));
      } catch (error) {
        const problem = asProblem(error);
        // Nobody answered: it stays decided, and the same key goes out again.
        if (problem.open) throw problem;
        forget((made) => made.key === key);
        tell(await whyNot(job, problem));
      }
      listeners.forEach((listener) => listener.answered());
    },
  });
  held.subscribe(() =>
    use.setState({ stuck: held.snapshot().filter((entry) => entry.state === 'stuck').length }),
  );
  onSignOut(() => held.flush());

  return {
    use,
    add(job: Job): string {
      const key = held.add(job);
      use.setState(({ made }) => {
        const all = new Map(made);
        for (const { id, version } of marks(job))
          all.set(id, { job, version, key, answered: null });
        return { made: all };
      });
      return key;
    },
    /** False when it was too late: the server has it already. */
    undo(key: string): boolean {
      if (!held.undo(key)) return false;
      forget((made) => made.key === key);
      return true;
    },
    flush: () => held.flush(),
    listen(listener: Listener): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** It counts for the thing as it was. When that comes back later, changed, it has a higher version and is open again. */
export const madeFor = <Job>(
  made: ReadonlyMap<string, Made<Job>>,
  thing: Mark,
): Made<Job> | null => {
  const its = made.get(thing.id);
  return its && its.version >= thing.version ? its : null;
};

/** How many decisions a number does not know that the server gave at `readAt`. Taken off it, the menu says the same as the page. */
export const notCountedYet = <Job>(
  made: ReadonlyMap<string, Made<Job>>,
  readAt: number,
  which: (job: Job) => boolean = () => true,
): number =>
  [...made.values()].filter(
    ({ job, answered }) => which(job) && (answered === null || answered > readAt),
  ).length;
