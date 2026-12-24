import { sendForm } from '@/api/client';
import type { Problem } from '@/api/problem';
import { isProblem } from '@/api/session';
import type { Claim, Receipt } from '@/api/types';
import { read, write } from '@/api/useApi';
import { alone } from '@/device/lock';

import {
  type Capture,
  type CategoryOf,
  fieldsOf,
  isReady,
  type LocalFile,
  type Step,
} from './capture';
import { partOf, store } from './store';

/** What became of a receipt when everything of it had arrived. */
export type Landed = {
  expenseId: string;
  version: number;
  claim: { id: string; title: string } | null;
  /** The expense is there, but the claim did not take it (it was handed in meanwhile). */
  claimProblem: Problem | null;
};

/** The record as it is afterwards; null: it has left the device. */
type Change = (now: Capture) => Capture | null;
type Done = { change: Change; landed?: Landed };

/** One request each (the claim needs a few). Whatever goes wrong is thrown as a Problem, and the same step is taken again. */
export const steps: Record<
  Exclude<Step, 'rest'>,
  (item: Capture, category: CategoryOf) => Promise<Done>
> = {
  upload: async (item) => {
    const receipt = item.sample
      ? await write(
          'post',
          '/receipts/sample',
          { body: { id: item.id, sample: item.sample } },
          item.id,
        )
      : await upload(item);
    return { change: (now) => ({ ...now, receipt }) };
  },

  look: async (item) => {
    const receipt = await read('/receipts/{id}', { path: { id: item.id } });
    return { change: (now) => ({ ...now, receipt }) };
  },

  create: async (item, category) => {
    const fields = fieldsOf(item, category);
    if (!isReady(fields)) return { change: (now) => now };
    const { version } = await write(
      'post',
      '/expenses',
      {
        body: { ...fields, id: item.expenseId, capturedAt: item.capturedAt, receiptId: item.id },
      },
      item.expenseId,
    );
    return { change: (now) => ({ ...now, version }) };
  },

  claim: async (item) => {
    const landed = { expenseId: item.expenseId, version: item.version ?? 1 };
    try {
      const { id, title } = await place(item);
      return {
        change: () => null,
        landed: { ...landed, claim: { id, title }, claimProblem: null },
      };
    } catch (error) {
      if (!isProblem(error, 'wrong_state', 'not_found', 'already_claimed', 'demo_shared'))
        throw error;
      return { change: () => null, landed: { ...landed, claim: null, claimProblem: error } };
    }
  },

  finish: async (item) => ({
    change: () => null,
    landed: {
      expenseId: item.expenseId,
      version: item.version ?? 1,
      claim: null,
      claimProblem: null,
    },
  }),

  drop: async (item) => {
    await forget(item);
    return { change: () => null };
  },
};

async function upload({ id, capturedAt }: Capture): Promise<Receipt> {
  return sendPicture(id, await store.file(id), capturedAt);
}

/** Sends a picture. `id` is made on the device, so that sending it twice makes one receipt. */
export function sendPicture(
  id: string,
  file: LocalFile | null,
  capturedAt = new Date().toISOString(),
): Promise<Receipt> {
  const form = new FormData();
  form.append('id', id);
  form.append('capturedAt', capturedAt);
  if (file) form.append('file', partOf(file), file.name);
  return sendForm<Receipt>('/receipts', form, id);
}

/** One receipt after the other, over all tabs: two of them that begin a new claim must end up in the same one. */
async function place(item: Capture): Promise<{ id: string; title: string }> {
  const placed = await alone('claims', async () => {
    // Another receipt may have made the claim while this one was waiting for its turn.
    const choice = (await store.one(item.id))?.claim ?? item.claim;
    if (choice.kind === 'none') throw new Error('Nothing to do');
    let id = choice.kind === 'one' ? choice.id : null;
    if (choice.kind === 'newest') {
      const drafts = await read('/claims', { query: { state: 'draft', limit: 1 } });
      id = drafts.items[0]?.id ?? null;
    }
    if (id) return putInto(id, item);
    const key = choice.kind === 'new' ? choice.key : item.id;
    const body = { title: choice.title, expenseIds: [item.expenseId] };
    const made = await write('post', '/claims', { body }, key);
    if (choice.kind === 'new')
      for (const other of await store.all(item.owner))
        if (other.claim.kind === 'new' && other.claim.key === choice.key)
          await store.change(other.id, (now) => ({
            ...now,
            claim: { kind: 'one', id: made.id, title: made.title },
          }));
    return made;
  });
  return placed!;
}

/** A claim is sent as a whole. When somebody changed it in between, it is read again and tried again. */
async function putInto(id: string, item: Capture): Promise<Claim> {
  for (let tries = 1; ; tries++) {
    const claim = await read('/claims/{id}', { path: { id } });
    const inside = claim.expenses.map((expense) => expense.id);
    if (inside.includes(item.expenseId)) return claim;
    const body = {
      title: claim.title,
      expenseIds: [...inside, item.expenseId],
      version: claim.version,
    };
    try {
      return await write('put', '/claims/{id}', { path: { id }, body }, item.id);
    } catch (error) {
      if (!isProblem(error, 'stale') || tries === 4) throw error;
    }
  }
}

/** Takes back whatever the server has of it. What is not there (any more) is what we want. */
async function forget(item: Capture): Promise<void> {
  try {
    if (item.version !== null) await deleteExpense(item.expenseId);
    else if (item.receipt) await write('delete', '/receipts/{id}', { path: { id: item.id } }, '');
  } catch (error) {
    if (isProblem(error, 'not_found')) return;
    // The expense was made, but the answer never came back.
    if (isProblem(error, 'receipt_in_use')) return deleteExpense(item.expenseId);
    throw error;
  }
}

export async function deleteExpense(id: string): Promise<void> {
  try {
    const { version } = await read('/expenses/{id}', { path: { id } });
    await write('delete', '/expenses/{id}', { path: { id }, query: { version } }, '');
  } catch (error) {
    if (!isProblem(error, 'not_found')) throw error;
  }
}
