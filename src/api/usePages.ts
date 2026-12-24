import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useContext, useMemo } from 'react';

import type { Problem } from './problem';
import { type AnswerOf, type ParamsOf, type PathsWith, read, ShownContext } from './useApi';

type Paged<Item> = { items: Item[]; page: number; limit: number; total: number };

/** The lists of the contract that come page by page. */
type PagedPath = {
  [Path in PathsWith<'get'>]: AnswerOf<Path, 'get'> extends Paged<{ id: string }> ? Path : never;
}[PathsWith<'get'>];
type ItemOf<Path extends PagedPath> =
  AnswerOf<Path, 'get'> extends Paged<infer Item extends { id: string }> ? Item : never;
type QueryOf<Path extends PagedPath> =
  ParamsOf<Path, 'get'> extends { query?: infer Query } ? Omit<NonNullable<Query>, 'page'> : never;

/**
 * A list with "Show more": `const log = usePages('/activity', { group, limit: 30 }, { live: 20_000 })`. While another filter
 * loads, the rows from before stay. `more` is null when everything is there.
 */
export function usePages<Path extends PagedPath>(
  path: Path,
  query: QueryOf<Path>,
  { live = 0 }: { live?: number } = {},
) {
  const shown = useContext(ShownContext);
  const list = useInfiniteQuery<Paged<ItemOf<Path>>, Problem>({
    queryKey: [path, 'pages', query],
    queryFn: async ({ pageParam, signal }) => {
      const params = { query: { ...query, page: pageParam } } as unknown as ParamsOf<Path, 'get'>;
      return (await read(path, params, signal)) as unknown as Paged<ItemOf<Path>>;
    },
    initialPageParam: 1,
    getNextPageParam: ({ page, limit, total }) => (page * limit < total ? page + 1 : undefined),
    subscribed: shown,
    refetchInterval: live && shown ? live : false,
    placeholderData: keepPreviousData,
  });
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = list;
  const items = useMemo(() => {
    if (!data) return undefined;
    // Something new moves the others on by one place, so one of them can come twice.
    const known = new Map<string, ItemOf<Path>>();
    for (const page of data.pages) for (const one of page.items) known.set(one.id, one);
    return [...known.values()];
  }, [data]);
  return {
    list,
    items,
    total: data?.pages.at(-1)?.total ?? 0,
    more: hasNextPage ? () => void fetchNextPage() : null,
    busy: isFetchingNextPage,
  };
}
