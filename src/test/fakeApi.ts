import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import yaml from 'js-yaml';

import type { Me, Permission, Role } from '@/api/types';

/**
 * A server that answers with the examples of the contract and can be told how it feels, so that every state of a page can be seen
 * and tested without the real one. Used by tests (`install`) and by `npm run web:fake`; nothing of it is in the app.
 *
 * - `empty`: a company in which nothing has happened yet
 * - `slow`: every answer takes seconds
 * - `broken`: 500 for everything but signing in
 * - `refused`: pages are 403 `forbidden`, changes 403 `demo_shared`
 * - `offline`: no answer at all
 */
export const moods = ['normal', 'empty', 'slow', 'broken', 'refused', 'offline'] as const;
export type Mood = (typeof moods)[number];

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Answer = { status: number; type: string | null; examples: Record<string, Json> };
type Operation = { name: string; method: string; matches: RegExp; path: string; answer: Answer };

export type Seen = { operation: string; path: string; query: string; body: unknown };
type Reply = (seen: Seen) => Response | Json | Promise<Response | Json>;

type Options = {
  mood?: Mood;
  /** Who is signed in from the start; without it somebody has to come through a door first. */
  role?: Role;
  /** Milliseconds that `slow` takes. */
  delay?: number;
  /** Answers of a test in place of the examples: `{ 'GET /claims/{id}': () => claim }`. */
  replies?: Record<string, Reply>;
};

let contract: Operation[] | null = null;

/** Reads the contract once: every operation with the example of its first good answer. */
function operations(): Operation[] {
  if (contract) return contract;
  const text = readFileSync(join(process.cwd(), 'api/openapi.yaml'), 'utf8');
  // The JSON schema leaves days and moments as the text that they are.
  const document = yaml.load(text, { schema: yaml.JSON_SCHEMA }) as Record<string, Json>;
  const follow = (value: any): any =>
    value?.$ref
      ? follow(
          value.$ref
            .slice(2)
            .split('/')
            .reduce((at: any, key: string) => at[key], document),
        )
      : value;
  const found: Operation[] = [];
  for (const [path, methods] of Object.entries(document.paths as Record<string, any>))
    for (const [method, operation] of Object.entries(methods as Record<string, any>)) {
      if (!operation.operationId) continue;
      const [status, response] = Object.entries(operation.responses as Record<string, any>)
        .filter(([code]) => code.startsWith('2'))
        .map(([code, given]) => [Number(code), follow(given)] as const)
        // What was made just now is the usual case, not what was there already.
        .sort(([one], [other]) => (method === 'post' ? other - one : one - other))[0]!;
      const [type = null, content] = Object.entries<any>(response.content ?? {})[0] ?? [];
      const examples = content?.examples
        ? Object.fromEntries(
            Object.entries<any>(content.examples).map(([key, given]) => [key, follow(given).value]),
          )
        : content?.example !== undefined
          ? { example: content.example }
          : {};
      found.push({
        name: `${method.toUpperCase()} ${path}`,
        method: method.toUpperCase(),
        matches: new RegExp(`^${path.replace(/\{\w+\}/g, '[^/]+')}$`),
        path,
        answer: { status, type, examples },
      });
    }
  // "/payments/ready" before "/payments/{id}".
  contract = found.sort((one, other) => one.path.split('{').length - other.path.split('{').length);
  return contract;
}

const people: Record<Role, { id: string; en: string; ar: string; job: [string, string] }> = {
  employee: { id: '102', en: 'Priya Nair', ar: 'بريا ناير', job: ['Consultant', 'مستشارة'] },
  manager: {
    id: '101',
    en: 'Layla Mansour',
    ar: 'ليلى منصور',
    job: ['Head of Strategy', 'رئيسة قسم الاستراتيجية'],
  },
  finance: {
    id: '104',
    en: 'Fatima Al Suwaidi',
    ar: 'فاطمة السويدي',
    job: ['Head of Finance', 'رئيسة المالية'],
  },
  admin: { id: '106', en: 'Hana Kim', ar: 'هانا كيم', job: ['Office manager', 'مديرة المكتب'] },
};

const finance: Permission[] = [
  'approve',
  'see_company',
  'pay',
  'decide_vat',
  'set_budgets',
  'see_people',
  'see_activity',
];
const permissions: Record<Role, Permission[]> = {
  employee: [],
  manager: ['approve', 'see_team'],
  finance,
  admin: [...finance, 'change_people', 'change_rules'],
};

/** The example of the contract, as somebody of this role. */
function asRole(me: Me, role: Role): Me {
  const { id, en, ar, job } = people[role];
  return {
    ...me,
    person: {
      ...me.person,
      id: `01a2a7ec-2200-7000-8000-000000000${id}`,
      name: { en, ar },
      email: `${en.toLowerCase().replaceAll(' ', '.')}@seventhdune.example`,
      jobTitle: { en: job[0], ar: job[1] },
      role,
    },
    can: permissions[role],
  };
}

const zeroed = new Set(['amount', 'count', 'total', 'lines', 'people', 'suggested', 'expenses']);

/** The same answer in a company in which nothing has happened yet. */
function emptied(value: Json, key = ''): Json {
  if (Array.isArray(value)) return [];
  if (typeof value === 'number') return zeroed.has(key) ? 0 : value;
  if (typeof value !== 'object' || value === null) return value;
  const inner = Object.fromEntries(
    Object.entries(value).map(([name, given]) => [name, emptied(given, name)]),
  );
  if (!('outlook' in inner)) return inner;
  return {
    ...inner,
    budget: null,
    left: null,
    usedPercent: null,
    outlook: 'no_budget',
    forecast: null,
  };
}
/** These exist in every company from its first day. */
const alwaysThere = new Set([
  'GET /health',
  'GET /config',
  'GET /reference',
  'GET /me',
  'GET /rules',
]);
const entrance = (name: string) =>
  name.includes(' /auth/') || alwaysThere.has(name) || name.includes('/samples/');

const problem = (status: number, code: string, more: object = {}) =>
  Response.json(
    { type: `https://masroof.example/problems/${code}`, title: code, status, code, ...more },
    { status, headers: { 'content-type': 'application/problem+json' } },
  );

/** Something that looks like a receipt, where the contract has only "a picture". */
const picture = (title: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900" font-family="monospace" fill="#1e191a"><rect width="600" height="900" fill="#fff"/><text x="300" y="110" font-size="38" text-anchor="middle">${title}</text><text x="300" y="160" font-size="22" text-anchor="middle">TRN 100482917300003</text><g font-size="26"><text x="60" y="300">Total</text><text x="540" y="300" text-anchor="end">186.00</text><text x="60" y="350">VAT 5%</text><text x="540" y="350" text-anchor="end">8.86</text></g><path d="M60 420h480M60 560h480" stroke="#1e191a" stroke-width="3" stroke-dasharray="10 8"/></svg>`;

const pause = (milliseconds: number, signal?: AbortSignal | null) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, milliseconds);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

export function fakeApi(options: Options = {}) {
  const now = { mood: options.mood ?? 'normal', role: options.role ?? null };
  const seen: Seen[] = [];

  /** Throws where a network would not answer. */
  async function answer(request: Request, signal?: AbortSignal | null): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api(?=\/)/, '');
    const operation = operations().find(
      (one) => one.method === request.method && one.matches.test(path),
    );
    if (now.mood === 'offline') throw new TypeError('Failed to fetch');
    if (!operation) return problem(404, 'not_found');

    const { name, answer: usual } = operation;
    const body = await bodyOf(request);
    const asked: Seen = { operation: name, path, query: url.search.slice(1), body };
    seen.push(asked);
    if (now.mood === 'slow') await pause(options.delay ?? 6_000, signal);
    if (now.mood === 'broken' && !entrance(name))
      return problem(500, 'internal', { requestId: '9f2c1a7e' });
    if (now.mood === 'refused' && !entrance(name))
      return problem(403, request.method === 'GET' ? 'forbidden' : 'demo_shared');

    const own = options.replies?.[name];
    if (own) {
      const given = await own(asked);
      return given instanceof Response ? given : Response.json(given);
    }
    if (name === 'POST /auth/demo') now.role = (body as { role: Role }).role;
    if (name === 'POST /auth/sign-in') now.role = 'admin';
    if (!now.role && name !== 'POST /auth/sign-out' && !isPublic(name))
      return problem(401, 'signed_out');
    if (name === 'POST /auth/sign-out') now.role = null;

    if (usual.status === 204) return new Response(null, { status: 204 });
    if (usual.type?.startsWith('image/'))
      return new Response(picture(path.split('/')[2] ?? ''), {
        headers: { 'content-type': 'image/svg+xml' },
      });
    if (usual.type === 'text/csv')
      return new Response('Date,Amount\r\n2026-12-24,186.00\r\n', {
        headers: {
          'content-type': 'text/csv',
          'content-disposition': 'attachment; filename="masroof.csv"',
        },
      });
    return Response.json(shaped(name, usual.examples), { status: usual.status });
  }

  function shaped(name: string, examples: Record<string, Json>): Json {
    const role = now.role ?? 'employee';
    const first = Object.values(examples)[0] ?? null;
    if (name === 'GET /me') return asRole(first as unknown as Me, role) as unknown as Json;
    if (name.startsWith('POST /auth/')) {
      const session = first as { [key: string]: Json };
      return { ...session, me: asRole(session.me as unknown as Me, role) as unknown as Json };
    }
    const given = name === 'GET /home' ? (examples[role] ?? examples.finance ?? first) : first;
    const empty =
      now.mood === 'empty' &&
      name.startsWith('GET ') &&
      !alwaysThere.has(name) &&
      !/receipts/.test(name);
    return empty ? emptied(given) : given;
  }

  return {
    seen,
    answer,
    /** Changes the mood while a page is open. */
    be(mood: Mood) {
      now.mood = mood;
    },
    /** Takes the place of `fetch` in a test. */
    install() {
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
        answer(
          input instanceof Request ? input : new Request(input, init),
          init?.signal ?? (input instanceof Request ? input.signal : null),
        )) as typeof fetch;
      return this;
    },
  };
}

const isPublic = (name: string) =>
  ['GET /health', 'GET /config', 'POST /auth/demo', 'POST /auth/sign-in'].includes(name) ||
  name.startsWith('GET /samples/');

async function bodyOf(request: Request): Promise<unknown> {
  if (request.method === 'GET' || request.method === 'DELETE') return null;
  const text = await request.text().catch(() => '');
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
