import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useConnection } from '@/api/connection';
import type { Problem } from '@/api/problem';
import type { ExpenseCheck, NewExpense } from '@/api/types';
import { write } from '@/api/useApi';
import { newId } from '@/device/ids';
import { type Fields, isReady } from '@/outbox/capture';

const quiet = 400;

/**
 * What the rules say while the person is still typing. It is asked when they have paused for a moment, and the last answer stays until the
 * next one is there. Without a network there is none, and the form works all the same.
 */
export function useCheck(
  fields: Fields | null,
  about: { id: string; capturedAt: string; receiptId: string | null },
): ExpenseCheck | null {
  const online = useConnection((connection) => connection.online);
  const body: NewExpense | null = fields && isReady(fields) ? { ...fields, ...about } : null;
  const text = JSON.stringify(body);
  const [asked, setAsked] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setAsked(text), quiet);
    return () => clearTimeout(timer);
  }, [text]);
  const check = useQuery<ExpenseCheck, Problem>({
    queryKey: ['check', about.id, asked],
    queryFn: () =>
      write('post', '/expenses/check', { body: JSON.parse(asked) as NewExpense }, newId()),
    enabled: online && asked !== 'null',
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    gcTime: 60_000,
  });
  return body ? (check.data ?? null) : null;
}
