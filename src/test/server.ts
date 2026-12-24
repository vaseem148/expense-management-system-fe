import type { Me, Schema } from '@/api/types';

/** One request as the server would see it. */
export type Seen = {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
  headers: Headers;
};
type Reply = Response | object | null | Promise<Response | object | null>;

/**
 * A small server for unit tests in place of `fetch`: `const server = answerWith({ 'GET /claims': (seen) => page })`. An object is sent as JSON
 * with 200, a Response as it is. What is not listed is 404. `server.seen` has all requests.
 */
export function answerWith(replies: Record<string, (seen: Seen) => Reply>) {
  const seen: Seen[] = [];
  const fetcher = jest.fn(async (request: Request, init?: RequestInit): Promise<Response> => {
    const url = new URL(request.url);
    const text = request.method === 'GET' ? '' : await request.clone().text();
    let body: unknown = text;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // A form with a file stays as it is.
    }
    const now: Seen = {
      method: request.method,
      path: url.pathname.replace(/^\/api/, ''),
      query: Object.fromEntries(url.searchParams),
      body,
      headers: new Headers(request.headers),
    };
    seen.push(now);
    const reply = replies[`${now.method} ${now.path}`];
    if (!reply) return problem(404, 'not_found');
    const stopped = new Promise<never>((_, reject) =>
      init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))),
    );
    const given = await Promise.race([reply(now), stopped]);
    return given instanceof Response ? given.clone() : Response.json(given);
  });
  globalThis.fetch = fetcher as unknown as typeof fetch;
  return { seen, of: (what: string) => seen.filter((one) => `${one.method} ${one.path}` === what) };
}

export const problem = (status: number, code: string, details: object = {}) =>
  Response.json(
    { type: `https://masroof.example/problems/${code}`, title: code, status, code, details },
    { status, headers: { 'content-type': 'application/problem+json' } },
  );

/** Never answers. */
export const silence = () => new Promise<never>(() => {});

const id = (end: string) => `01a2a7ec-2200-7000-8000-0000000${end}`;

export const priya: Me = {
  person: {
    id: id('00102'),
    name: { en: 'Priya Nair', ar: 'بريا ناير' },
    email: 'priya.nair@seventhdune.example',
    jobTitle: { en: 'Consultant', ar: 'مستشارة' },
    role: 'employee',
    grade: 'consultant',
    departmentId: id('00201'),
    managerId: id('00101'),
    ibanEnd: '6041',
    active: true,
    editable: false,
    version: 1,
  },
  can: [],
  company: {
    name: { en: 'Seventh Dune Consulting', ar: 'الكثيب السابع للاستشارات' },
    trn: '100482917300003',
    financeAbove: { amount: 500000, currency: 'AED' },
  },
  demo: { endsAt: '2026-12-26T08:10:00Z' },
};

export const sessionOf = (me: Me = priya, accessToken = 'token-1'): Schema<'Session'> => ({
  accessToken,
  expiresIn: 900,
  refreshToken: null,
  me,
});
