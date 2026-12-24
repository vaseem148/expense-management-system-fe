import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { asProblem, type Problem } from '@/api/problem';
import type { Claim, Expense } from '@/api/types';
import { read, readAgain, write } from '@/api/useApi';
import type { ClaimChoice } from '@/outbox/capture';

type Which = Pick<Expense, 'id' | 'claim'>;

/** The claim with other expenses than before. Read first, so that nothing that came into it meanwhile gets lost. */
async function change(id: string, how: (inside: string[]) => string[]): Promise<Claim> {
  const claim = await read('/claims/{id}', { path: { id } });
  const expenseIds = how(claim.expenses.map((expense) => expense.id));
  const body = { title: claim.title, expenseIds, version: claim.version };
  return write('put', '/claims/{id}', { path: { id }, body }, '');
}

/** An expense lies in one claim only: it is taken out of the old one before it goes into the new one. */
export async function moveTo(
  choice: ClaimChoice,
  expenses: readonly Which[],
): Promise<Claim | null> {
  const target = choice.kind === 'one' ? choice.id : null;
  const moving = expenses.map((expense) => expense.id);
  const old = new Set(
    expenses.flatMap(({ claim }) => (claim && claim.id !== target ? claim.id : [])),
  );
  for (const id of old) await change(id, (inside) => inside.filter((one) => !moving.includes(one)));
  if (target) return change(target, (inside) => [...new Set([...inside, ...moving])]);
  if (choice.kind !== 'new') return null;
  return write(
    'post',
    '/claims',
    { body: { title: choice.title, expenseIds: moving } },
    choice.key,
  );
}

/** The same with a button: a second tap does nothing, and `problem` says what went wrong. */
export function useMove() {
  const queries = useQueryClient();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  /** The claim in which they are now, null for none, undefined when it did not work. */
  async function move(choice: ClaimChoice, expenses: readonly Which[]) {
    if (running.current) return undefined;
    running.current = true;
    setBusy(true);
    setProblem(null);
    try {
      return await moveTo(choice, expenses);
    } catch (error) {
      setProblem(asProblem(error));
      return undefined;
    } finally {
      running.current = false;
      setBusy(false);
      void readAgain(queries);
    }
  }
  return { move, busy, problem };
}
