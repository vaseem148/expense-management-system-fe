import { type Made, notCountedYet } from './resting';

const made = (answered: number | null, job = 'match'): Made<string> => ({
  job,
  version: 1,
  key: 'key',
  answered,
});

it('counts what the server did not know when it gave its number', () => {
  const all = new Map([
    ['resting', made(null)],
    ['answered later', made(200)],
    ['known already', made(50)],
    ['another job', made(null, 'refuse')],
  ]);
  expect(notCountedYet(all, 100)).toBe(3);
  expect(notCountedYet(all, 100, (job) => job === 'match')).toBe(2);
  expect(notCountedYet(all, 300, (job) => job === 'match')).toBe(1);
});
