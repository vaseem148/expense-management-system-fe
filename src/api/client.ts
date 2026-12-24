import createClient from 'openapi-fetch';

import { apiAddress } from './address';
import { carry, carryFile, carryForm } from './carry';
import { Problem, problemFrom } from './problem';
import type { paths } from './schema';
import { another, token, useSession } from './session';

/** Answers to GET with their fingerprint. An unchanged answer comes back as an empty 304, and the one from here is used. */
const known = new Map<string, { tag: string; body: string }>();
const atMost = 150;

export function forgetAnswers(): void {
  known.clear();
}

function keep(url: string, tag: string, body: string): void {
  known.delete(url);
  known.set(url, { tag, body });
  if (known.size > atMost) known.delete(known.keys().next().value!);
}

/** Sends a request in the name of the person who is signed in. A token that ran out is changed once, for all requests together. */
async function withToken<Answer>(
  request: Request,
  send: (request: Request) => Promise<Answer>,
  statusOf: (answer: Answer) => number,
): Promise<Answer> {
  const again = request.clone();
  const first = await token();
  if (!first) throw new Problem('signed_out', { status: 401 });
  request.headers.set('Authorization', `Bearer ${first}`);
  const answer = await send(request);
  if (statusOf(answer) !== 401) return answer;
  const second = await another(first);
  if (!second) throw new Problem('signed_out', { status: 401 });
  again.headers.set('Authorization', `Bearer ${second}`);
  return send(again);
}

async function authorized(request: Request): Promise<Response> {
  const person = useSession.getState().me?.person.id;
  const before = request.method === 'GET' ? known.get(request.url) : undefined;
  if (before) request.headers.set('If-None-Match', before.tag);
  const answer = await withToken(
    request,
    (sent) => carry(sent),
    (given) => given.status,
  );
  if (request.method !== 'GET') return answer;
  if (answer.status === 304 && before)
    return new Response(before.body, {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  const tag = answer.headers.get('ETag');
  if (!answer.ok || !tag) return answer;
  const body = await answer.text();
  // An answer for somebody who has signed out meanwhile is not kept for the next person.
  if (useSession.getState().me?.person.id === person) keep(request.url, tag, body);
  return new Response(body, { status: answer.status, headers: answer.headers });
}

/** The typed client: `await answer(api.GET('/claims/{id}', { params: { path: { id } } }))`. Pages use useGet and useSend instead. */
export const api = createClient<paths>({ baseUrl: apiAddress, fetch: authorized });

/** Unpacks what openapi-fetch brings: the answer itself, or a Problem is thrown. */
export async function answer<T>(
  sent: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await sent;
  if (!response.ok) throw problemFrom(response.status, error);
  return data as T;
}

/** A picture, a PDF or a CSV: these need the token too, so they cannot simply stand in the address of an image or a link. */
export async function getFile(
  path: string,
  signal?: AbortSignal,
): Promise<{ file: Blob; name: string | null }> {
  const request = new Request(`${apiAddress}${path}`, signal ? { signal } : {});
  const { answer: given, file } = await withToken(
    request,
    carryFile,
    (brought) => brought.answer.status,
  );
  if (!given.ok) throw problemFrom(given.status, await readProblem(file));
  const name = /filename="?([^";]+)"?/.exec(given.headers.get('Content-Disposition') ?? '')?.[1];
  return { file, name: name ?? null };
}

/** Sends a form with a file in it. The key makes sure that it arrives once, however often it is sent. */
export async function sendForm<T>(path: string, form: FormData, key: string): Promise<T> {
  const request = new Request(`${apiAddress}${path}`, {
    method: 'POST',
    body: form,
    headers: { 'Idempotency-Key': key },
  });
  const given = await withToken(request, carryForm, (answer) => answer.status);
  const text = await given.text();
  const body: unknown = text ? readJson(text) : null;
  if (!given.ok) throw problemFrom(given.status, body);
  return body as T;
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const readProblem = async (file: Blob): Promise<unknown> => readJson(await file.text());
