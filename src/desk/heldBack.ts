/**
 * A decision rests for a few seconds on the device before it is sent, so that "Undo" can really take it back: the server knows no
 * way to undo an approval. It goes out when its time is over, when the next decision is made, and when the page is left. Every try
 * carries the same key, so an answer that got lost never decides twice.
 */
export type HeldState = 'held' | 'sending' | 'stuck';

export type Held<Job> = { id: string; job: Job; state: HeldState };

type Options<Job> = {
  /** Sends the job. Resolves when the server has answered, whatever it said; rejects when no answer came. */
  send: (job: Job, key: string) => Promise<void>;
  newKey: () => string;
  /** How long "Undo" is there. */
  rest?: number;
  /** Pauses before the next tries when no answer comes. After the last one a person has to try again. */
  pauses?: readonly number[];
};

export class HeldBack<Job> {
  private entries: readonly (Held<Job> & { tries: number })[] = [];
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly listeners = new Set<() => void>();

  constructor(private readonly options: Options<Job>) {}

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  readonly snapshot = (): readonly Held<Job>[] => this.entries;

  /** Whatever was held before goes out now: only the last decision can be taken back. */
  add(job: Job): string {
    void this.flush();
    const id = this.options.newKey();
    this.change([...this.entries, { id, job, state: 'held', tries: 0 }]);
    this.later(id, this.options.rest ?? 8000);
    return id;
  }

  /** True when it was still here. False: it is on its way, nothing can be taken back any more. */
  undo(id: string): boolean {
    const entry = this.entries.find((one) => one.id === id);
    if (entry?.state !== 'held') return false;
    this.stop(id);
    this.change(this.entries.filter((one) => one.id !== id));
    return true;
  }

  /** Sends everything that is held or stuck, at once. Resolves when all of it had its answer, or none came. */
  async flush(): Promise<void> {
    const waiting = this.entries.filter((entry) => entry.state !== 'sending');
    await Promise.all(waiting.map((entry) => this.go(entry.id)));
  }

  private async go(id: string): Promise<void> {
    this.stop(id);
    const entry = this.entries.find((one) => one.id === id);
    if (!entry || entry.state === 'sending') return;
    this.set(id, { state: 'sending', tries: entry.tries + 1 });
    try {
      await this.options.send(entry.job, id);
      this.change(this.entries.filter((one) => one.id !== id));
    } catch {
      this.set(id, { state: 'stuck' });
      const pause = (this.options.pauses ?? [3000, 8000, 20000])[entry.tries];
      if (pause !== undefined) this.later(id, pause);
    }
  }

  private later(id: string, after: number) {
    this.timers.set(
      id,
      setTimeout(() => void this.go(id), after),
    );
  }

  private stop(id: string) {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
  }

  private set(id: string, change: Partial<Held<Job> & { tries: number }>) {
    this.change(this.entries.map((one) => (one.id === id ? { ...one, ...change } : one)));
  }

  private change(entries: readonly (Held<Job> & { tries: number })[]) {
    this.entries = entries;
    for (const listener of this.listeners) listener();
  }
}
