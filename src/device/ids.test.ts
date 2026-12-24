import { newId } from './ids';

it('makes UUIDs of version 7 that sort by their time', () => {
  const early = newId(Date.UTC(2026, 11, 24, 8));
  const late = newId(Date.UTC(2026, 11, 24, 8) + 1);
  for (const id of [early, late])
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  // The first 48 bits are the moment itself: 24 December 2026, 08:00 UTC.
  expect(early.replace(/-/g, '').slice(0, 12)).toBe('01a2a7106800');
  expect(early < late).toBe(true);
});

it('never makes the same id twice', () => {
  const now = Date.now();
  expect(new Set(Array.from({ length: 1000 }, () => newId(now))).size).toBe(1000);
});
