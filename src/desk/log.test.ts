import type { Schema } from '@/api/types';

import { byDay, joined, pathOf } from './log';

const line = (id: string, at: string) => ({ id, at }) as Schema<'Activity'>;

it('puts a new heading where the day in Dubai changes', () => {
  const days = byDay([
    line('c', '2026-12-24T05:00:00Z'),
    line('b', '2026-12-23T20:00:00Z'),
    line('a', '2026-12-23T19:59:00Z'),
  ]);
  expect(days.map((one) => [one.day, one.items.map((item) => item.id).join()])).toEqual([
    ['2026-12-24', 'c,b'],
    ['2026-12-23', 'a'],
  ]);
});

it('shows a line once although two pages have it', () => {
  const page = (...ids: string[]) => ids.map((id) => line(id, '2026-12-24T05:00:00Z'));
  expect(joined([page('d', 'c', 'b'), page('b', 'a')]).map((one) => one.id)).toEqual([
    'd',
    'c',
    'b',
    'a',
  ]);
});

it('knows where each line leads', () => {
  expect(pathOf({ kind: 'claim', id: '7' })).toBe('/claims/7');
  expect(pathOf({ kind: 'rule', id: 'too_old' })).toBe('/rules');
  expect(pathOf(null)).toBeNull();
});
