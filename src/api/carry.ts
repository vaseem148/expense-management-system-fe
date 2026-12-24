import createClient from 'openapi-fetch';

import { apiAddress } from './address';
import { lost, reached, useConnection } from './connection';
import { Problem } from './problem';
import type { paths } from './schema';

/** Whoever has not answered for so long is asleep: then the first answer may take a minute. */
const asleepAfter = 10 * 60_000;
const patience = { awake: 20_000, asleep: 90_000 };
/** A picture over a weak line takes its time. */
const patienceForFiles = 120_000;
const slow = 4_000;

let lastAnswer = 0;

/** For tests: the server was never asked, or it answered just now. */
export function setLastAnswer(at: number): void {
  lastAnswer = at;
}

/**
 * Takes a request to the server and brings the whole answer back, or throws a Problem: no way to it, or no answer in time. No
 * request of the app waits for ever, so no button stays busy for ever.
 */
async function bring<Body>(
  request: Request,
  read: (answer: Response) => Promise<Body>,
  wait?: number,
): Promise<{ answer: Response; body: Body }> {
  const asleep = Date.now() - lastAnswer > asleepAfter;
  const stop = new AbortController();
  const given: AbortSignal | undefined = request.signal ?? undefined;
  const leave = () => stop.abort();
  if (given?.aborted) leave();
  given?.addEventListener('abort', leave);
  let late = false;
  const end = setTimeout(
    () => {
      late = true;
      stop.abort();
    },
    wait ?? (asleep ? patience.asleep : patience.awake),
  );
  const wake = asleep
    ? setTimeout(() => useConnection.setState({ waking: true }), slow)
    : undefined;
  try {
    const answer = await fetch(request, { signal: stop.signal });
    const body = await read(answer);
    // 502 to 504 come from a proxy in front of a server that is not there (yet).
    if (answer.status < 502 || answer.status > 504) lastAnswer = Date.now();
    reached();
    return { answer, body };
  } catch (error) {
    if (given?.aborted) throw error;
    if (late) {
      useConnection.setState({ waking: false });
      throw new Problem('no_answer');
    }
    lost();
    throw new Problem('no_network');
  } finally {
    clearTimeout(end);
    clearTimeout(wake);
    given?.removeEventListener('abort', leave);
  }
}

export async function carry(request: Request, wait?: number): Promise<Response> {
  const { answer, body } = await bring(request, (given) => given.text(), wait);
  // These have no body by definition, and the constructor insists on it.
  const empty = answer.status === 204 || answer.status === 304;
  return new Response(empty ? null : body, { status: answer.status, headers: answer.headers });
}

export const carryForm = (request: Request) => carry(request, patienceForFiles);

export async function carryFile(request: Request): Promise<{ answer: Response; file: Blob }> {
  const { answer, body } = await bring(request, (given) => given.blob());
  return { answer, file: body };
}

/** For the few operations that need nobody to be signed in. */
export const open = createClient<paths>({
  baseUrl: apiAddress,
  fetch: (request) => carry(request),
});
