import '@/design/testing';

import { act } from 'react';
import { View } from 'react-native';

import { Button, Txt } from '@/design';
import { openPage, pressOn, seen, until } from '@/test/desk';

import { useGet, useSend } from './useApi';

const claim = '01a2a7ec-2200-7000-8000-000000000501';
let words = 'Lunch with the client';

/** The smallest page that reads something and changes something. */
function Page() {
  const read = useGet('/claims/{id}', { path: { id: claim } });
  const write = useSend('post', '/claims/{id}/comments');
  return (
    <View>
      <Txt>{read.data?.title ?? 'nothing yet'}</Txt>
      <Txt>{write.problem ? `problem ${write.problem.code}` : 'fine'}</Txt>
      <Button
        label="Send"
        onPress={() => void write.send({ path: { id: claim }, body: { text: words } })}
      />
    </View>
  );
}

type Sent = { key: string | null; body: unknown };

/** Answers in the order given; `null` is an answer that gets lost. What was sent, with its key, is written down. */
async function open(...answers: (number | null)[]) {
  const sent: Sent[] = [];
  let reads = 0;
  await openPage(<Page />, 'employee', {
    'GET /claims/{id}': () => {
      reads += 1;
      return { id: claim, title: `read ${reads} times` };
    },
  } as never);
  const behind = globalThis.fetch;
  globalThis.fetch = (async (input: Request | string | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    if (request.method !== 'POST') return behind(request);
    sent.push({ key: request.headers.get('Idempotency-Key'), body: await request.clone().json() });
    await new Promise((resolve) => setTimeout(resolve, 30));
    const status = answers.shift();
    if (status === null) throw new TypeError('Failed to fetch');
    if (status === undefined || status < 300) return behind(request);
    return new Response(JSON.stringify({ title: 'No', status, code: 'stale' }), {
      status,
      headers: { 'content-type': 'application/problem+json' },
    });
  }) as typeof fetch;
  await until(() => seen('read 1 times'));
  return { sent };
}

const send = async () => {
  await pressOn('button', 'Send');
  await act(async () => new Promise((resolve) => setTimeout(resolve, 60)));
};

test('a second tap while the first is on its way does nothing, and then everything is read again', async () => {
  const { sent } = await open();
  await pressOn('button', 'Send');
  await pressOn('button', 'Send');
  await until(() => seen('read 2 times'));
  expect(sent).toHaveLength(1);
  expect(sent[0]?.key).toMatch(/^[0-9a-f-]{36}$/);
});

test('an answer that got lost is asked for again with the same key', async () => {
  const { sent } = await open(null, 201);
  await send();
  await until(() => sent.length === 2 && seen('read 2 times'));
  expect(sent[1]?.key).toBe(sent[0]?.key);
  expect(seen('fine')).toBe(true);
});

test('after two lost answers the next tap still means the same, other words mean something new', async () => {
  const { sent } = await open(null, null, 201);
  await send();
  await until(() => seen('problem no_network'));
  await send();
  await until(() => sent.length === 3);
  expect(new Set(sent.map(({ key }) => key)).size).toBe(1);
  words = 'Dinner with the client';
  await until(() => seen('read 2 times'));
  await send();
  await until(() => sent.length === 4);
  expect(sent[3]?.key).not.toBe(sent[0]?.key);
});

test('when somebody was faster the page shows at once how it is, and the next try is a new one', async () => {
  const { sent } = await open(409, 201);
  await send();
  await until(() => seen('problem stale') && seen('read 2 times'));
  await send();
  await until(() => sent.length === 2);
  expect(sent[1]?.key).not.toBe(sent[0]?.key);
});
