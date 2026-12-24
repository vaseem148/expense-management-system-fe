import { answerWith, priya, problem, sessionOf, silence } from '@/test/server';

import { setLastAnswer } from './carry';
import { answer, api, forgetAnswers } from './client';
import { useConnection } from './connection';
import { signInToDemo, signOut, useSession } from './session';

jest.mock('@/device/storage', () => {
  const stored = new Map<string, string>();
  return {
    recall: (key: string) => stored.get(key) ?? null,
    remember: (key: string, value: string | null) =>
      value === null ? stored.delete(key) : stored.set(key, value),
    onRemembered: () => () => {},
  };
});

const home = () => answer(api.GET('/home'));

async function signedIn(more: Parameters<typeof answerWith>[0] = {}, expiresIn = 900) {
  answerWith({ 'POST /auth/demo': () => ({ ...sessionOf(), expiresIn }) });
  await signInToDemo('employee');
  return answerWith(more);
}

beforeEach(async () => {
  answerWith({ 'POST /auth/sign-out': () => new Response(null, { status: 204 }) });
  await signOut();
  forgetAnswers();
  setLastAnswer(Date.now());
});
afterEach(() => jest.useRealTimers());

it('opens one door for two quick taps', async () => {
  const server = answerWith({ 'POST /auth/demo': () => sessionOf() });
  await Promise.all([signInToDemo('employee'), signInToDemo('employee'), signInToDemo('manager')]);
  expect(server.of('POST /auth/demo')).toHaveLength(1);
  expect(server.seen[0]!.body).toEqual({ role: 'employee', client: 'native' });
  expect(useSession.getState()).toMatchObject({ phase: 'in', me: priya, opening: null });
});

it('knocks again while the server is starting, and gives up at a clear no', async () => {
  jest.useFakeTimers();
  let tries = 0;
  const server = answerWith({
    'POST /auth/demo': () =>
      ++tries < 3 ? new Response('Bad gateway', { status: 502 }) : sessionOf(),
  });
  const opening = signInToDemo('finance');
  await jest.advanceTimersByTimeAsync(7_000);
  await opening;
  expect(server.seen).toHaveLength(3);

  answerWith({ 'POST /auth/demo': () => problem(429, 'too_many_requests', { seconds: 600 }) });
  await expect(signInToDemo('finance')).rejects.toMatchObject({
    code: 'too_many_requests',
    details: { seconds: 600 },
  });
  expect(useSession.getState().opening).toBeNull();
});

it('refreshes once for all requests that wait, and sends each of them again with the new token', async () => {
  const server = await signedIn({
    'POST /auth/refresh': () => sessionOf(priya, 'token-2'),
    'GET /home': (seen) =>
      seen.headers.get('Authorization') === 'Bearer token-2'
        ? { ok: true }
        : problem(401, 'signed_out'),
  });
  const answers = await Promise.all(Array.from({ length: 8 }, home));
  expect(answers).toHaveLength(8);
  expect(server.of('POST /auth/refresh')).toHaveLength(1);
  expect(server.of('GET /home')).toHaveLength(16);
});

it('asks for a new token before the old one runs out on its way', async () => {
  const server = await signedIn(
    { 'POST /auth/refresh': () => sessionOf(priya, 'token-2'), 'GET /home': () => ({ ok: true }) },
    20,
  );
  await home();
  expect(server.seen.map((seen) => seen.path)).toEqual(['/auth/refresh', '/home']);
});

it('says that the session is over when the server refuses the refresh, and asks nothing more', async () => {
  const server = await signedIn({ 'GET /home': () => problem(401, 'signed_out') });
  answerWith({
    'GET /home': () => problem(401, 'signed_out'),
    'POST /auth/refresh': () => problem(401, 'signed_out'),
  });
  await expect(home()).rejects.toMatchObject({ code: 'signed_out' });
  expect(useSession.getState()).toMatchObject({ phase: 'over', me: priya });
  const later = answerWith({});
  await expect(home()).rejects.toMatchObject({ code: 'signed_out' });
  expect(later.seen).toHaveLength(0);
  expect(server.seen).toHaveLength(0);
});

it('stays signed in when the refresh finds no network', async () => {
  await signedIn({}, 20);
  globalThis.fetch = jest.fn(async () => {
    throw new TypeError('Failed to fetch');
  });
  await expect(home()).rejects.toMatchObject({ code: 'no_network' });
  expect(useSession.getState().phase).toBe('in');
  expect(useConnection.getState().online).toBe(false);
  answerWith({ 'POST /auth/refresh': () => sessionOf(), 'GET /home': () => ({ ok: true }) });
  await home();
  expect(useConnection.getState().online).toBe(true);
});

it('does not wait for ever, and says after four seconds that the server is waking up', async () => {
  await signedIn({ 'GET /home': silence });
  jest.useFakeTimers();
  setLastAnswer(Date.now());
  const quick = home().catch((error) => error);
  await jest.advanceTimersByTimeAsync(20_000);
  expect(await quick).toMatchObject({ code: 'no_answer' });

  setLastAnswer(0);
  const asleep = home().catch((error) => error);
  await jest.advanceTimersByTimeAsync(4_000);
  expect(useConnection.getState().waking).toBe(true);
  await jest.advanceTimersByTimeAsync(86_000);
  expect(await asleep).toMatchObject({ code: 'no_answer' });
  expect(useConnection.getState().waking).toBe(false);
});

it('uses an answer again when the server says that nothing has changed', async () => {
  let version = 1;
  const server = await signedIn({
    'GET /home': (seen) =>
      seen.headers.get('If-None-Match') === `W/"${version}"`
        ? new Response(null, { status: 304 })
        : Response.json({ version }, { headers: { ETag: `W/"${version}"` } }),
  });
  expect(await home()).toEqual({ version: 1 });
  expect(await home()).toEqual({ version: 1 });
  version = 2;
  expect(await home()).toEqual({ version: 2 });
  expect(server.seen.map((seen) => seen.headers.get('If-None-Match'))).toEqual([
    null,
    'W/"1"',
    'W/"1"',
  ]);
});

it('forgets who it was when signing out, even when the server does not hear it', async () => {
  await signedIn({});
  globalThis.fetch = jest.fn(async () => {
    throw new TypeError('Failed to fetch');
  });
  await signOut();
  expect(useSession.getState()).toMatchObject({ phase: 'out', me: null });
  await expect(home()).rejects.toMatchObject({ code: 'signed_out' });
});
