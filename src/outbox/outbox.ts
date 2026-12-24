import type { QueryClient } from '@tanstack/react-query';
import { create } from 'zustand';

import { useConnection } from '@/api/connection';
import { asProblem } from '@/api/problem';
import { useSession } from '@/api/session';
import type { Reference, SampleId } from '@/api/types';
import { keyOf, readAgain, write } from '@/api/useApi';
import { newId } from '@/device/ids';
import { alone, hold, isHeld } from '@/device/lock';

import {
  type Capture,
  type CategoryOf,
  type ClaimChoice,
  type Edits,
  type LocalFile,
  nextStep,
  type Step,
} from './capture';
import { deleteExpense, type Landed, steps } from './steps';
import { store } from './store';

type Outbox = {
  /** Receipts of the person who is signed in, the oldest first. */
  items: Capture[];
  /** The device has told what lies on it. */
  ready: boolean;
  /** What is being sent right now. */
  busy: Readonly<Record<string, Step>>;
  /** What arrived since the app was opened. */
  landed: Readonly<Record<string, Landed>>;
};

const empty: Outbox = { items: [], ready: false, busy: {}, landed: {} };
export const useOutbox = create<Outbox>(() => empty);

let queries: QueryClient | null = null;

const owner = () => {
  const { phase, me } = useSession.getState();
  return phase === 'out' ? null : (me?.person.id ?? null);
};

const category: CategoryOf = (id) =>
  (id &&
    queries
      ?.getQueryData<Reference>(keyOf('/reference', {}))
      ?.categories.find((one) => one.id === id)) ||
  null;

/* What the pages do. Every function first writes to the device and only then thinks about the network. */

const first = (
  page: string,
  choice: ClaimChoice,
  edits: Edits,
): Omit<Capture, 'sample' | 'picture'> => ({
  id: newId(),
  owner: owner() ?? '',
  capturedAt: new Date().toISOString(),
  edits,
  claim: choice,
  wish: 'hold',
  page,
  receipt: null,
  expenseId: newId(),
  version: null,
  refused: null,
});

/** Several files are several receipts, one after the other. */
export async function takeFiles(
  files: readonly LocalFile[],
  page: string,
  choice: ClaimChoice,
  edits: Edits = {},
): Promise<void> {
  for (const file of files) {
    const { name, type, size } = file;
    const item = { ...first(page, choice, edits), sample: null, picture: { name, type, size } };
    await store.add(item, file);
    await refresh();
    start(item.id);
  }
}

export async function takeSample(
  sample: SampleId,
  page: string,
  choice: ClaimChoice,
  edits: Edits = {},
): Promise<void> {
  const item = { ...first(page, choice, edits), sample, picture: null };
  await store.add(item, null);
  await refresh();
  start(item.id);
}

/** What is being typed is kept too, so that a reload loses nothing. */
export const keep = (id: string, edits: Edits, claim: ClaimChoice): Promise<unknown> =>
  change(id, (now) => (now.wish === 'hold' ? { ...now, edits, claim } : now));

/** The person is done with it: from here on it takes care of itself. */
export async function save(id: string, edits: Edits, claim: ClaimChoice): Promise<void> {
  await change(id, (now) => ({ ...now, edits, claim, wish: 'save', page: null, refused: null }));
  start(id);
}

/** The person has gone to another page without a decision: it is kept under Expenses, in no claim. What was refused stays refused. */
export async function leave(id: string, edits: Edits): Promise<void> {
  await change(id, (now) =>
    now.wish === 'hold'
      ? { ...now, edits, claim: { kind: 'none' }, wish: 'save', page: null }
      : now,
  );
  start(id);
}

/** Back to the page: a day or an amount is missing, or the server said no. */
export async function takeBack(id: string, page: string): Promise<void> {
  await change(id, (now) => ({ ...now, wish: 'hold', page, refused: null }));
  start(id);
}

export async function throwAway(id: string): Promise<void> {
  await change(id, (now) => ({ ...now, wish: 'gone', page: null, refused: null }));
  start(id);
}

/** Once more, for example because Claude did not answer the first time. What was typed stays. */
export async function readOnceMore(id: string): Promise<void> {
  const receipt = await write('post', '/receipts/{id}/read', { path: { id } }, newId());
  await change(id, (now) => ({ ...now, receipt }));
  start(id);
}

/** Takes the last step back, wherever the receipt is by now. */
export async function undo(id: string): Promise<void> {
  if (await store.one(id)) return throwAway(id);
  const landed = useOutbox.getState().landed[id];
  if (!landed) return;
  await deleteExpense(landed.expenseId);
  if (queries) void readAgain(queries);
}

/** Everything of this person leaves the device, for example when they sign out. */
export async function clearOutbox(): Promise<void> {
  const person = owner();
  if (person) for (const item of await store.all(person)) await store.change(item.id, () => null);
  await refresh();
}

/** Resolves when the receipt has arrived, when it needs the person, or when it takes too long to wait for it. */
export function arrival(id: string, patience: number): Promise<Landed | null> {
  return new Promise((resolve) => {
    const look = () => {
      const { landed, items } = useOutbox.getState();
      const item = items.find((one) => one.id === id);
      const over = landed[id] || !item || item.refused || !useConnection.getState().online;
      if (over) end(landed[id] ?? null);
    };
    const end = (landed: Landed | null) => {
      clearTimeout(timer);
      stop();
      resolve(landed);
    };
    const timer = setTimeout(() => end(null), patience);
    const stop = useOutbox.subscribe(look);
    look();
  });
}

/* Pages hold what they show. */

/** Called by the page that captures, once. The answer ends it. */
export function openPage(page: string): () => void {
  const free = hold(`page.${page}`);
  void adopt(page);
  return free;
}

/** After a reload the page finds again what it had in its hands. */
async function adopt(page: string): Promise<void> {
  await refresh();
  for (const item of useOutbox.getState().items)
    if (item.wish === 'hold' && item.page !== page && !(await isHeld(`page.${item.page}`)))
      await change(item.id, (now) => (now.wish === 'hold' ? { ...now, page } : now));
}

const left = new Map<string, number>();

/** What a closed page has left behind is saved under Expenses. A page that is only loading again has a few seconds to come back. */
async function saveLeftBehind(): Promise<void> {
  for (const item of useOutbox.getState().items) {
    if (item.wish !== 'hold' || (item.page && (await isHeld(`page.${item.page}`)))) {
      left.delete(item.id);
      continue;
    }
    const since = left.get(item.id);
    if (since === undefined) left.set(item.id, Date.now());
    else if (Date.now() - since > 4_000) {
      left.delete(item.id);
      await save(item.id, item.edits, { kind: 'none' });
    }
  }
}

/* The way to the server. */

async function refresh(): Promise<void> {
  const person = owner();
  const items = person ? await store.all(person) : [];
  if (person !== owner()) return;
  items.sort((a, b) => (a.id < b.id ? -1 : 1));
  useOutbox.setState({ items, ready: true });
}

async function change(
  id: string,
  how: (now: Capture) => Capture | null,
  arrived?: Landed,
): Promise<Capture | null> {
  const next = await store.change(id, how);
  useOutbox.setState(({ items, landed }) => ({
    items: next
      ? items.map((one) => (one.id === id ? next : one))
      : items.filter((one) => one.id !== id),
    ...(arrived ? { landed: { ...landed, [id]: arrived } } : null),
  }));
  return next;
}

const working = new Set<string>();
const askedAgain = new Set<string>();

/** Goes on with a receipt, in this tab or in the one that is at it already. */
function start(id: string): void {
  if (working.has(id)) {
    askedAgain.add(id);
    return;
  }
  working.add(id);
  void alone(`item.${id}`, () => carryOn(id), true)
    .catch(() => {})
    .finally(() => {
      working.delete(id);
      setBusy(id, null);
      if (askedAgain.delete(id)) start(id);
    });
}

const startAll = () => {
  for (const item of useOutbox.getState().items)
    if (nextStep(item, category) !== 'rest') start(item.id);
};

function setBusy(id: string, step: Step | null): void {
  useOutbox.setState(({ busy }) => {
    if ((busy[id] ?? null) === step) return {};
    const { [id]: _, ...others } = busy;
    return { busy: step ? { ...others, [id]: step } : others };
  });
}

/** How long it waits: between two looks at the reader, and after a request that did not get through. Tests make it shorter. */
export const pace = {
  look: 1_000,
  laterLook: 3_000,
  failed: [2_000, 5_000, 15_000, 30_000, 60_000],
};

async function carryOn(id: string): Promise<void> {
  let failures = 0;
  let looks = 0;
  for (;;) {
    const item = await store.one(id);
    if (!item || item.owner !== owner() || useSession.getState().phase !== 'in') return;
    const step = nextStep(item, category);
    if (step === 'rest') return;
    if (step === 'look') await rest(looks++ < 30 ? pace.look : pace.laterLook);
    setBusy(id, step);
    try {
      const { change: how, landed } = await steps[step](item, category);
      await change(id, how, landed);
      failures = 0;
      if (queries && (landed || step === 'drop')) void readAgain(queries);
    } catch (error) {
      setBusy(id, null);
      const problem = asProblem(error);
      if (problem.code === 'signed_out') return;
      if (problem.open || problem.code === 'too_many_requests') {
        const asked = (problem.details.seconds ?? 0) * 1_000;
        await rest(Math.max(asked, pace.failed[Math.min(failures++, pace.failed.length - 1)]!));
        continue;
      }
      const { code, details, errors } = problem;
      await change(id, (now) => ({ ...now, refused: { step, code, details, errors } }));
    }
  }
}

const sleepers = new Set<() => void>();

/** Waits, but not longer than until the network is back or the person says "Try now". */
function rest(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    const wake = () => {
      clearTimeout(timer);
      sleepers.delete(wake);
      resolve();
    };
    const timer = setTimeout(wake, milliseconds);
    sleepers.add(wake);
  });
}

export function tryNow(): void {
  for (const wake of [...sleepers]) wake();
  startAll();
}

/** Once, when the app starts. Goes on with everything that lies on the device. */
export function startOutbox(client: QueryClient): () => void {
  queries = client;
  const all = () => void refresh().then(startAll, () => {});
  const stops = [
    store.watch(all),
    useSession.subscribe((now, before) => {
      if (now.me?.person.id !== before.me?.person.id) {
        useOutbox.setState(empty);
        all();
      } else if (now.phase === 'in' && before.phase !== 'in') tryNow();
    }),
    useConnection.subscribe((now, before) => {
      if (now.online && !before.online) tryNow();
    }),
  ];
  // Now and then: for receipts of a page that was closed, and of a tab that was closed while it was sending.
  const timer = setInterval(() => {
    if (useOutbox.getState().items.length === 0) return;
    saveLeftBehind().then(startAll, () => {});
  }, 5_000);
  all();
  return () => {
    stops.forEach((stop) => stop());
    clearInterval(timer);
    for (const wake of [...sleepers]) wake();
  };
}
