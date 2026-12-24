import { act } from 'react';

import type { Schema } from '@/api/types';
import { example, find, openPage, pressOn, screenOf, seen, until } from '@/test/desk';
import { clear } from '@/test/web';

import { ActivityScreen } from './ActivityScreen';

const mockGo = jest.fn();
jest.mock('@/frame/paths', () => ({
  ...jest.requireActual<object>('@/frame/paths'),
  link: (path: string) => ({ href: path, onPress: () => mockGo(path) }),
}));

type Activity = Schema<'Activity'>;

/** Sixty things, one every ten minutes, the newest a moment ago. The first two are those of the contract. */
async function log() {
  const { items } = await example<{ items: [Activity, Activity] }>('/activity');
  const [payment, rule] = items;
  const now = Date.now();
  const at = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
  return Array.from({ length: 60 }, (_, index): Activity => ({
    ...(index === 1 ? rule : payment),
    id: `${payment.id.slice(0, -4)}${String(index).padStart(4, '0')}`,
    at: at(index * 10),
    ...(index > 1 ? { about: `P-2026-${String(index).padStart(4, '0')}`, link: null } : null),
  }));
}

async function open() {
  const items = await log();
  return openPage(<ActivityScreen />, 'finance', {
    'GET /activity': ({ query }) => {
      const page = Number(new URLSearchParams(query).get('page'));
      return {
        items: items.slice((page - 1) * 30, page * 30),
        page,
        limit: 30,
        total: 60,
      } as never;
    },
  });
}

beforeEach(() => screenOf(1440));
afterEach(async () => {
  mockGo.mockClear();
  await clear();
});

it('says who did what under the day, and opens what it is about', async () => {
  await open();
  await until(() => seen('Fatima Al Suwaidi'));
  const day = document.querySelector('[role=heading][aria-level="2"]')!;
  expect(['Today', 'Yesterday']).toContain(day.textContent);
  const line = find('link', /P-2026-0031.*6,896\.00/)!;
  await act(async () => line.click());
  expect(mockGo).toHaveBeenCalledWith('/payments/01a2a7ec-2200-7000-8000-000000000901');
  await act(async () => find('link', /Hana Kim.*Receipt/)!.click());
  expect(mockGo).toHaveBeenLastCalledWith('/rules');
  // What this person may not open is said, but is no link.
  expect(seen('P-2026-0007')).toBe(true);
  expect(find('link', /P-2026-0007/)).toBeUndefined();
});

it('brings older things when asked, each of them once', async () => {
  const server = await open();
  await until(() => seen('P-2026-0029'));
  expect(seen('P-2026-0030')).toBe(false);
  await pressOn('button', 'Show older');
  await until(() => seen('P-2026-0059'));
  expect(find('button', 'Show older')).toBeUndefined();
  expect(document.querySelectorAll('[role=listitem]')).toHaveLength(60);
  expect(server.seen.some((one) => /(^|&)page=2(&|$)/.test(one.query))).toBe(true);
});

it('asks the server for one kind and for one person', async () => {
  const server = await open();
  await until(() => seen('Fatima Al Suwaidi'));
  const asked = (part: string) =>
    server.seen.some((one) => one.operation === 'GET /activity' && one.query.includes(part));
  await pressOn('radio', 'Rules and people');
  await until(() => asked('group=settings'));
  await pressOn('combobox', 'People');
  await until(() => find('option', /Layla Mansour/) !== undefined);
  await pressOn('option', /Layla Mansour/);
  await until(() => asked('personId=01a2a7ec-2200-7000-8000-000000000101'));
});

it('says that nothing has happened yet', async () => {
  const server = await openPage(<ActivityScreen />, 'finance', {
    'GET /activity': () => ({ items: [], page: 1, limit: 30, total: 0 }) as never,
  });
  await until(() => seen('Nothing has happened yet.'));
  expect(server.seen.filter((one) => one.operation === 'GET /activity')).toHaveLength(1);
});
