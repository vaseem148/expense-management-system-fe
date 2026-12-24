import { fakeApi, type Mood } from './fakeApi';

const ask = async (
  api: ReturnType<typeof fakeApi>,
  method: string,
  path: string,
  body?: object,
) => {
  const answer = await api.answer(
    new Request(`http://localhost/api${path}`, {
      method,
      ...(body && { body: JSON.stringify(body) }),
    }),
  );
  return { status: answer.status, body: answer.status === 204 ? null : await answer.json() };
};

it('lets nobody in before a door was opened, and answers as that person afterwards', async () => {
  const api = fakeApi();
  expect(await ask(api, 'GET', '/home')).toMatchObject({
    status: 401,
    body: { code: 'signed_out' },
  });
  const session = await ask(api, 'POST', '/auth/demo', { role: 'finance', client: 'web' });
  expect(session.body.me).toMatchObject({
    person: { role: 'finance' },
    can: expect.arrayContaining(['pay']),
  });
  expect((await ask(api, 'GET', '/home')).body.finance).not.toBeNull();
  expect((await ask(api, 'POST', '/auth/sign-out', {})).status).toBe(204);
  expect((await ask(api, 'GET', '/me')).status).toBe(401);
});

it('tells "/payments/ready" from "/payments/{id}"', async () => {
  const api = fakeApi({ role: 'finance' });
  await ask(api, 'GET', '/payments/ready');
  await ask(api, 'GET', '/payments/01a2a7ec-2200-7000-8000-000000000901?x=1');
  expect(api.seen.map((one) => one.operation)).toEqual([
    'GET /payments/ready',
    'GET /payments/{id}',
  ]);
  expect((await ask(api, 'GET', '/nowhere')).status).toBe(404);
});

it.each<[Mood, number, object]>([
  [
    'normal',
    200,
    { total: expect.any(Number), items: expect.arrayContaining([expect.anything()]) },
  ],
  ['empty', 200, { total: 0, items: [] }],
  ['broken', 500, { code: 'internal', requestId: expect.any(String) }],
  ['refused', 403, { code: 'forbidden' }],
])('can be %s', async (mood, status, body) => {
  const api = fakeApi({ role: 'employee', mood });
  expect(await ask(api, 'GET', '/claims')).toMatchObject({ status, body });
  // Signing in works in every mood, otherwise no page could be looked at.
  expect((await ask(api, 'POST', '/auth/refresh', {})).status).toBe(200);
});

it('can be slow, gone, and well again', async () => {
  const api = fakeApi({ role: 'employee', mood: 'slow', delay: 30 });
  const began = Date.now();
  await ask(api, 'GET', '/claims');
  expect(Date.now() - began).toBeGreaterThanOrEqual(25);
  api.be('offline');
  await expect(ask(api, 'GET', '/claims')).rejects.toThrow('Failed to fetch');
  api.be('normal');
  expect((await ask(api, 'GET', '/claims')).status).toBe(200);
});

it('gives the answer of a test in place of an example', async () => {
  const api = fakeApi({
    role: 'manager',
    replies: { 'GET /claims/{id}': () => ({ title: 'Mine' }) },
  });
  expect((await ask(api, 'GET', '/claims/17')).body).toEqual({ title: 'Mine' });
});
