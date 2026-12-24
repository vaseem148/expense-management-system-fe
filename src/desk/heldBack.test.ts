import { HeldBack } from './heldBack';

type Sent = { job: string; key: string };

function setUp(answers: (() => Promise<void>)[] = []) {
  const sent: Sent[] = [];
  let made = 0;
  const box = new HeldBack<string>({
    newKey: () => `key-${++made}`,
    send: (job, key) => {
      sent.push({ job, key });
      return (answers.shift() ?? (() => Promise.resolve()))();
    },
  });
  return { box, sent };
}

const settle = async () => {
  for (let at = 0; at < 5; at += 1) await Promise.resolve();
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('sends a decision only when the time for "Undo" is over', async () => {
  const { box, sent } = setUp();
  box.add('approve A');
  jest.advanceTimersByTime(7999);
  expect(sent).toEqual([]);
  jest.advanceTimersByTime(1);
  expect(sent).toEqual([{ job: 'approve A', key: 'key-1' }]);
  await settle();
  expect(box.snapshot()).toEqual([]);
});

it('takes a decision back while it is still here, and never afterwards', async () => {
  const { box, sent } = setUp([() => new Promise(() => undefined)]);
  const first = box.add('approve A');
  expect(box.undo(first)).toBe(true);
  jest.advanceTimersByTime(60_000);
  expect(sent).toEqual([]);

  const second = box.add('approve B');
  box.flush();
  expect(box.undo(second)).toBe(false);
  expect(sent.map((one) => one.job)).toEqual(['approve B']);
});

it('sends the decision before as soon as the next one is made, in this order', async () => {
  const { box, sent } = setUp();
  box.add('approve A');
  box.add('reject B');
  expect(sent.map((one) => one.job)).toEqual(['approve A']);
  jest.advanceTimersByTime(8000);
  await settle();
  expect(sent.map((one) => one.job)).toEqual(['approve A', 'reject B']);
});

it('sends once when the page is left while the timer runs out', async () => {
  const { box, sent } = setUp([() => new Promise(() => undefined)]);
  box.add('approve A');
  box.flush();
  box.flush();
  jest.advanceTimersByTime(60_000);
  expect(sent).toHaveLength(1);
});

it('tries again with the same key when no answer came, and then waits for a person', async () => {
  const lost = () => Promise.reject(new Error('no answer'));
  const { box, sent } = setUp([lost, lost, lost, lost]);
  box.add('approve A');
  box.flush();
  await settle();
  expect(box.snapshot()[0]?.state).toBe('stuck');
  for (const pause of [3000, 8000, 20000]) {
    jest.advanceTimersByTime(pause);
    await settle();
  }
  expect(sent).toHaveLength(4);
  expect(new Set(sent.map((one) => one.key)).size).toBe(1);
  jest.advanceTimersByTime(600_000);
  expect(sent).toHaveLength(4);

  box.flush();
  await settle();
  expect(sent).toHaveLength(5);
  expect(box.snapshot()).toEqual([]);
});

it('tells its listeners about every change', () => {
  const { box } = setUp();
  const seen: string[] = [];
  const stop = box.subscribe(() =>
    seen.push(
      box
        .snapshot()
        .map((one) => one.state)
        .join(),
    ),
  );
  const id = box.add('approve A');
  box.undo(id);
  stop();
  box.add('approve B');
  expect(seen).toEqual(['held', '']);
});
