import { setLastAnswer } from '@/api/carry';
import { useSession } from '@/api/session';
import { answerWith, priya, problem, sessionOf } from '@/test/server';

import { decide, isMade, listen, sendDecisions, undo, useDecisions } from './decisions';

const claim = { id: 'claim-1', version: 3, title: 'Dinner' };
const heard: string[] = [];
let answered = 0;
let stop = () => {};

/** Lets every answer that is on its way arrive, while the clock of the test stands still. */
const settle = async () => {
  for (let round = 0; round < 60; round += 1) await Promise.resolve();
};

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask'] });
  setLastAnswer(Date.now());
  heard.length = 0;
  answered = 0;
  useSession.setState({ phase: 'in', me: priya });
  useDecisions.setState({ made: new Map(), stuck: 0 });
  stop = listen({ tell: (text) => heard.push(text), answered: () => (answered += 1) });
});
afterEach(async () => {
  stop();
  jest.useRealTimers();
});

const server = (reply: () => object | Response) =>
  answerWith({
    'POST /auth/refresh': () => sessionOf(),
    'POST /claims/claim-1/actions': reply,
    'POST /approvals': reply,
    'GET /claims/claim-1': () => ({
      history: [
        {
          id: 'h',
          kind: 'manager_approved',
          at: '2026-12-24T10:02:00Z',
          by: { id: 'sara', name: { en: 'Sara Khan', ar: 'سارة خان' }, departmentId: 'd' },
          text: '',
        },
      ],
    }),
  });

test('an approval can be taken back for eight seconds, and then nothing was ever sent', async () => {
  const { of } = server(() => ({}));
  const id = decide({ action: 'approve', claim, reason: '' });
  expect(isMade(useDecisions.getState().made, claim)?.job.action).toBe('approve');
  await jest.advanceTimersByTimeAsync(7_000);
  expect(undo(id)).toBe(true);
  await jest.advanceTimersByTimeAsync(60_000);
  expect(of('POST /claims/claim-1/actions')).toHaveLength(0);
  expect(isMade(useDecisions.getState().made, claim)).toBeNull();
});

test('after its rest it goes out once, with the version that the person saw', async () => {
  const { of } = server(() => ({}));
  const id = decide({ action: 'request_changes', claim, reason: 'Who was there?' });
  await jest.advanceTimersByTimeAsync(8_100);
  await settle();
  expect(of('POST /claims/claim-1/actions').map((one) => one.body)).toEqual([
    { action: 'request_changes', reason: 'Who was there?', version: 3 },
  ]);
  expect(undo(id)).toBe(false);
  expect(answered).toBe(1);
  // It comes back later with a higher version: then it waits for a decision again.
  expect(isMade(useDecisions.getState().made, claim)).not.toBeNull();
  expect(isMade(useDecisions.getState().made, { ...claim, version: 5 })).toBeNull();
});

test('somebody else was quicker: says who and when, and the claim is open again', async () => {
  server(() => problem(409, 'stale', { version: 4 }));
  decide({ action: 'approve', claim, reason: '' });
  await sendDecisions();
  await settle();
  expect(heard).toEqual(['“Dinner”: Sara Khan approved this at 14:02.']);
  expect(isMade(useDecisions.getState().made, claim)).toBeNull();
});

test('of claims approved together only those that changed come back', async () => {
  server(() => ({
    results: [
      { id: 'claim-1', state: 'changes_requested', problem: 'stale' },
      { id: 'claim-2', state: 'approved', problem: null },
    ],
  }));
  const other = { id: 'claim-2', version: 1, title: 'Taxi' };
  decide({ action: 'approve_together', claims: [claim, other] });
  await sendDecisions();
  await settle();
  const { made } = useDecisions.getState();
  expect([isMade(made, claim), isMade(made, other)?.job.action]).toEqual([
    null,
    'approve_together',
  ]);
  expect(heard).toEqual(['1 claim changed in the meantime and waits below.']);
});
