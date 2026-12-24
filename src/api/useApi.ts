import {
  type QueryClient,
  type UseQueryResult,
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { createContext, useContext, useRef } from 'react';

import { newId } from '@/device/ids';

import { answer, api } from './client';
import { pictureKey } from './pictureKey';
import { asProblem, type Problem } from './problem';
import type { paths } from './schema';

type Operation<Path extends keyof paths, Method extends string> = Method extends keyof paths[Path]
  ? paths[Path][Method]
  : never;

export type PathsWith<Method extends string> = {
  [Path in keyof paths]: Operation<Path, Method> extends { responses: unknown } ? Path : never;
}[keyof paths];

type JsonOf<Response> = Response extends { content: { 'application/json': infer Body } }
  ? Body
  : null;

/** What comes back when it worked: the body of 200, 201 or 202, or null for 204. */
export type AnswerOf<Path extends keyof paths, Method extends string> =
  Operation<Path, Method> extends { responses: infer Responses }
    ? {
        [Status in keyof Responses]: Status extends 200 | 201 | 202 | 204
          ? JsonOf<Responses[Status]>
          : never;
      }[keyof Responses]
    : never;

/** `path` and `query` of an operation, as the contract names them. */
export type ParamsOf<Path extends keyof paths, Method extends string> =
  Operation<Path, Method> extends { parameters: infer Parameters }
    ? Pick<Parameters, Extract<keyof Parameters, 'path' | 'query'>>
    : object;

type BodyOf<Path extends keyof paths, Method extends string> =
  Operation<Path, Method> extends {
    requestBody: { content: { 'application/json': infer Body } };
  }
    ? { body: Body }
    : object;

/** The name of an answer in the cache. The address stands first: invalidating ['/claims'] reaches every list of claims. */
export const keyOf = <Path extends PathsWith<'get'>>(path: Path, params: ParamsOf<Path, 'get'>) =>
  [path, params] as const;

/** False for a page that lies under another one (only phones keep those): it does not ask the server. */
export const ShownContext = createContext(true);

const everyFewSeconds = 5_000;
const afterMistake = 15_000;

type GetOptions = {
  /** Ask again every few seconds while the page is open and visible. An unchanged answer costs an empty 304. */
  live?: boolean | number;
  /** False: do not ask yet, for example because an id is missing. */
  when?: boolean;
  /** While another page or filter loads, the rows from before stay. */
  keep?: boolean;
};

/**
 * Reads from the server: `const claim = useGet('/claims/{id}', { path: { id } }, { live: true })`. `claim.data` is typed by the
 * contract, `claim.error` is a Problem. What was read before stays in `data` while new answers come and also when one fails.
 */
export function useGet<Path extends PathsWith<'get'>>(
  path: Path,
  params: ParamsOf<Path, 'get'>,
  { live = false, when = true, keep = false }: GetOptions = {},
): UseQueryResult<AnswerOf<Path, 'get'>, Problem> {
  const shown = useContext(ShownContext);
  const pace = typeof live === 'number' ? live : everyFewSeconds;
  return useQuery<AnswerOf<Path, 'get'>, Problem>({
    queryKey: keyOf(path, params),
    queryFn: ({ signal }) => read(path, params, signal),
    enabled: when,
    subscribed: shown,
    refetchInterval: (query) =>
      live && shown
        ? query.state.status === 'error'
          ? Math.max(pace, afterMistake)
          : pace
        : false,
    ...(keep ? { placeholderData: keepPreviousData } : null),
  });
}

/** The same without a hook, for work that goes on without a page. */
export function read<Path extends PathsWith<'get'>>(
  path: Path,
  params: ParamsOf<Path, 'get'>,
  signal?: AbortSignal,
): Promise<AnswerOf<Path, 'get'>> {
  // The types of openapi-fetch are made for a path that stands in the code. Here it is a variable; ParamsOf has checked the rest.
  const get = api.GET as unknown as (path: string, init: object) => Parameters<typeof answer>[0];
  return answer(get(path, { params, signal })) as Promise<AnswerOf<Path, 'get'>>;
}

export type Method = 'post' | 'put' | 'delete';
export type Input<Path extends keyof paths, M extends Method> = ParamsOf<Path, M> & BodyOf<Path, M>;

/** Changes something. The key makes sure that the work is done once, however often the request is sent. */
export function write<M extends Method, Path extends PathsWith<M>>(
  method: M,
  path: Path,
  input: Input<Path, M>,
  key: string,
  /** `keepalive`: the browser finishes this request also when the page is closed. */
  more: { keepalive?: boolean } = {},
): Promise<AnswerOf<Path, M>> {
  const { body, ...params } = input as { body?: unknown };
  const send = { post: api.POST, put: api.PUT, delete: api.DELETE }[method] as unknown as (
    path: string,
    init: object,
  ) => Parameters<typeof answer>[0];
  const headers = method === 'post' ? { 'Idempotency-Key': key } : {};
  return answer(send(path, { params, body, headers, ...more })) as Promise<AnswerOf<Path, M>>;
}

type SendOptions<Path extends keyof paths, M extends Method> = {
  /** After it worked, before the lists are read again. */
  done?: (answer: AnswerOf<Path, M>, input: Input<Path, M>) => void;
  /** The answer already is the new state of a thing: under which name it is kept. */
  keepAs?: (answer: AnswerOf<Path, M>) => readonly unknown[] | null;
};

/**
 * Sends one intention of the person: `const act = useSend('post', '/claims/{id}/actions')`, then `act.send({ path, body })`.
 *
 * - A second tap while the first is on its way does nothing.
 * - An answer that got lost is asked for once more with the same Idempotency-Key. If that fails too, `act.problem` is set, and the next tap
 *   with the same content still has the same key: nothing happens twice.
 * - When it worked everything on the screen is read again.
 *
 * `send` resolves with the answer, or with null when it did not work or did nothing; it never throws.
 */
export function useSend<M extends Method, Path extends PathsWith<M>>(
  method: M,
  path: Path,
  { done, keepAs }: SendOptions<Path, M> = {},
) {
  const queries = useQueryClient();
  const busy = useRef(false);
  const intention = useRef<{ content: string; key: string } | null>(null);
  const mutation = useMutation<AnswerOf<Path, M>, Problem, { input: Input<Path, M>; key: string }>({
    mutationFn: ({ input, key }) => write(method, path, input, key),
    retry: (failures, problem) => failures < 1 && problem.status === 0,
    retryDelay: 1_000,
  });

  async function send(input: Input<Path, M>): Promise<AnswerOf<Path, M> | null> {
    if (busy.current) return null;
    busy.current = true;
    const content = JSON.stringify(input);
    if (intention.current?.content !== content) intention.current = { content, key: newId() };
    try {
      const result = await mutation.mutateAsync({ input, key: intention.current.key });
      intention.current = null;
      const name = keepAs?.(result);
      if (name) queries.setQueryData(name, result);
      done?.(result, input);
      void readAgain(queries);
      return result;
    } catch (error) {
      const problem = asProblem(error);
      // A clear no ends the intention. Without an answer it may have worked, so the key stays.
      if (!problem.open) intention.current = null;
      // Somebody was faster, or the state is another one now: show at once how it is.
      if (problem.status === 409 || problem.status === 404) void readAgain(queries);
      return null;
    } finally {
      busy.current = false;
    }
  }

  return {
    send,
    busy: mutation.isPending,
    problem: mutation.error,
    /** Takes the message away, for example when a sheet is opened again. */
    clear: mutation.reset,
  };
}

/** Everything that is on the screen now is asked for at once, the rest when it is shown the next time. */
/** Pictures stay: they never change, and loading them again would make them blink. */
export const readAgain = (queries: QueryClient) =>
  queries.invalidateQueries({ predicate: (query) => query.queryKey[0] !== pictureKey });
