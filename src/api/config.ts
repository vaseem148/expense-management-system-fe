import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { open } from './carry';
import { answer } from './client';
import type { Problem } from './problem';
import type { Schema } from './types';

/** What the server says about itself, also to somebody who has not signed in: which doors are open, and who reads the receipts. */
export const useConfig = (): UseQueryResult<Schema<'Config'>, Problem> =>
  useQuery<Schema<'Config'>, Problem>({
    queryKey: ['/config', {}],
    queryFn: ({ signal }) => answer(open.GET('/config', { signal })),
    staleTime: 10 * 60_000,
  });
