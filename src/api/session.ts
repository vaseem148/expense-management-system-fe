import { create } from 'zustand';

import { onRemembered, recall, remember } from '@/device/storage';

import { open } from './carry';
import { asProblem, Problem, problemFrom } from './problem';
import { client, keepRefreshToken, sent } from './refreshToken';
import type { Me, Role, Schema } from './types';

type Session = {
  /** `over`: somebody was signed in and the server does not know the session any more. The page stays, a sheet asks to sign in. */
  phase: 'out' | 'in' | 'over';
  me: Me | null;
  /** The door that was pressed and is not open yet. */
  opening: Role | 'email' | null;
};

/** The access token lives only here, in memory, for a quarter of an hour. */
let access: { token: string; until: number } | null = null;

/**
 * Who was signed in last on this device is remembered (name and role, no token): so the app opens at once, also without a network,
 * while the session is renewed behind it.
 */
function remembered(text = recall('me')): Me | null {
  try {
    const me = JSON.parse(text ?? 'null') as Me | null;
    return me?.person?.id ? me : null;
  } catch {
    return null;
  }
}

export const useSession = create<Session>(() => {
  const me = remembered();
  return { phase: me ? 'in' : 'out', me, opening: null };
});

/** For pages behind the frame: there is always somebody. */
export function useMe(): Me {
  const me = useSession((session) => session.me);
  if (!me) throw new Error('This page is only for people who are signed in');
  return me;
}

function enter(session: Schema<'Session'>): void {
  // Renewed 30 seconds early, so that a request never leaves with a token that runs out on its way.
  access = { token: session.accessToken, until: Date.now() + (session.expiresIn - 30) * 1000 };
  remember('me', JSON.stringify(session.me));
  useSession.setState({ phase: 'in', me: session.me });
}

async function keep(session: Schema<'Session'>): Promise<void> {
  if (session.refreshToken) await keepRefreshToken(session.refreshToken);
  enter(session);
}

let renewing: Promise<string | null> | null = null;

/** One refresh at a time for all requests that wait for it. Null: nobody is signed in (any more). Throws when nobody answered. */
export function renew(): Promise<string | null> {
  renewing ??= ask().finally(() => {
    renewing = null;
  });
  return renewing;
}

async function ask(): Promise<string | null> {
  const before = useSession.getState();
  if (before.phase !== 'in') return null;
  const { data, error, response } = await open.POST('/auth/refresh', {
    body: await sent(),
    // The browser finishes this request also when the page is closed or loaded again in the middle of it. Otherwise the server
    // would have changed the token, and the browser would never have heard of the new one.
    keepalive: true,
  });
  // Meanwhile somebody signed out, or another tab signed in as somebody else: this answer belongs to nobody.
  if (useSession.getState().me?.person.id !== before.me?.person.id) return null;
  if (data) {
    await keep(data);
    return data.accessToken;
  }
  const problem = problemFrom(response.status, error);
  if (problem.code !== 'signed_out') throw problem;
  access = null;
  useSession.setState({ phase: 'over' });
  return null;
}

/** The token for a request: the one in memory, or a new one when it has run out. */
export async function token(): Promise<string | null> {
  if (useSession.getState().phase !== 'in') return null;
  return access && access.until > Date.now() ? access.token : renew();
}

/** The server did not take this token: another one, unless a request beside this one has brought it already. */
export async function another(refused: string): Promise<string | null> {
  if (access && access.token !== refused) return access.token;
  access = null;
  return renew();
}

const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * One click at a door. Every click would make a small world of its own on the server, so a second tap does nothing. While the
 * server is starting, the proxy in front of it answers 502 to 504: then we knock again for a while.
 */
export async function signInToDemo(role: Role, patience = 90_000): Promise<void> {
  if (useSession.getState().opening) return;
  useSession.setState({ opening: role });
  const end = Date.now() + patience;
  try {
    for (;;) {
      const { data, error, response } = await open.POST('/auth/demo', { body: { role, client } });
      if (data) return await keep(data);
      const starting = response.status >= 502 && response.status <= 504;
      if (!starting || Date.now() > end) throw problemFrom(response.status, error);
      await pause(3_000);
    }
  } catch (error) {
    throw asProblem(error);
  } finally {
    useSession.setState({ opening: null });
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  if (useSession.getState().opening) return;
  useSession.setState({ opening: 'email' });
  try {
    const { data, error, response } = await open.POST('/auth/sign-in', {
      body: { email: email.trim(), password, client },
    });
    if (!data) throw problemFrom(response.status, error);
    await keep(data);
  } catch (error) {
    throw asProblem(error);
  } finally {
    useSession.setState({ opening: null });
  }
}

/** What still has to go to the server in the name of this person, for example a decision that rests for "Undo". */
const beforeLeaving = new Set<() => Promise<void>>();
export function onSignOut(work: () => Promise<void>): () => void {
  beforeLeaving.add(work);
  return () => {
    beforeLeaving.delete(work);
  };
}

/** Forgets everything here at once, and tells the server. Without a network the server hears of it at the next start. */
export async function signOut(): Promise<void> {
  await Promise.race([Promise.all([...beforeLeaving].map((work) => work())), pause(3_000)]);
  const body = await sent();
  access = null;
  remember('me', null);
  remember('leaving', '1');
  useSession.setState({ phase: 'out', me: null });
  await tellGoodbye(body);
}

async function tellGoodbye(body: { refreshToken?: string }): Promise<void> {
  try {
    const { response } = await open.POST('/auth/sign-out', { body, keepalive: true });
    if (!response.ok) return;
    await keepRefreshToken(null);
    remember('leaving', null);
  } catch {
    // No network: the cookie stays in the browser, but the app does not use it, and it says goodbye at the next start.
  }
}

/** Once, when the app starts. */
export function startSession(): () => void {
  if (useSession.getState().phase === 'in') renew().catch(() => {});
  else if (recall('leaving')) sent().then(tellGoodbye);
  return onRemembered((key, value) => {
    if (key !== 'me') return;
    const now = useSession.getState().me;
    const other = remembered(value);
    if (other?.person.id === now?.person.id) return;
    // Another tab signed out, or in as somebody else: the cookie belongs to that person now, so this tab follows.
    access = null;
    useSession.setState({ phase: other ? 'in' : 'out', me: other });
  });
}

export const isProblem = (error: unknown, ...of: Problem['code'][]): error is Problem =>
  error instanceof Problem && (of.length === 0 || of.includes(error.code));
