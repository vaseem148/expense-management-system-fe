import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

import { recall, remember } from '@/device/storage';

import { open } from './carry';
import { forgetAnswers } from './client';
import { useConnection, watchConnection } from './connection';
import type { Problem } from './problem';
import { renew, useSession } from './session';
import { keyOf } from './useApi';

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: Problem;
  }
}

export function createQueries(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Always try: whether there is a network is known only after trying, and a page can say what is wrong.
        networkMode: 'always',
        refetchOnReconnect: true,
        staleTime: 2_000,
        gcTime: 30 * 60_000,
        retry: (failures, problem) => failures < 2 && problem.open && problem.code !== 'no_network',
        retryDelay: (attempt) => 1_000 * 2 ** attempt,
      },
      mutations: { networkMode: 'always' },
    },
  });
}

/** Categories, currencies and samples are kept on the device: a form works without a network. */
const kept = keyOf('/reference', {});

/** Connects the cache with the device: network, visibility, and whose data these are. Returns how to end it. */
export function connectQueries(queries: QueryClient): () => void {
  try {
    const reference = JSON.parse(recall('reference') ?? 'null');
    if (reference) queries.setQueryData(kept, reference, { updatedAt: 0 });
  } catch {
    // An old or broken copy is replaced by the next answer.
  }
  const stops = [
    queries.getQueryCache().subscribe(({ query, type }) => {
      if (type === 'updated' && query.queryKey[0] === kept[0] && query.state.data)
        remember('reference', JSON.stringify(query.state.data));
      // What a person may do has changed: ask who I am now, and the navigation follows.
      if (type === 'updated' && (query.state.error as Problem | null)?.code === 'forbidden')
        renew().catch(() => {});
    }),
    useConnection.subscribe((now, before) => {
      if (now.online !== before.online) onlineManager.setOnline(now.online);
    }),
    watchConnection(() => open.GET('/health')),
    useSession.subscribe((now, before) => {
      // Nobody ever sees what the person before them has read.
      if (now.me?.person.id !== before.me?.person.id) {
        forgetAnswers();
        queries.clear();
      } else if (now.phase === 'in' && before.phase === 'over') void queries.invalidateQueries();
    }),
  ];
  if (Platform.OS !== 'web') {
    const state = AppState.addEventListener('change', (now) =>
      focusManager.setFocused(now === 'active'),
    );
    stops.push(() => state.remove());
  }
  return () => stops.forEach((stop) => stop());
}
