import { words } from './texts';

const { en, ar } = words;
const aed = (amount: number) => ({ amount, currency: 'AED' });
const spoken = (pieces: (string | { value: string })[]) =>
  pieces.map((piece) => (typeof piece === 'string' ? piece : piece.value)).join('');

beforeAll(() => jest.useFakeTimers({ now: new Date('2026-12-24T08:00:00Z') }));
afterAll(() => jest.useRealTimers());

it('writes a near day small in the middle of a sentence, but not a weekday or a month', () => {
  expect(en.home.cardLine('4417', '2026-12-23')).toBe('Card 4417, yesterday. No receipt yet');
  expect(en.home.cardLine('4417', '2026-12-22')).toBe('Card 4417, Tuesday. No receipt yet');
  expect(en.home.cardLine('4417', '2026-11-30')).toBe('Card 4417, 30 Nov. No receipt yet');
  expect(en.approvals.since(3, '2026-12-22T09:00:00Z')).toBe('3 expenses · waiting since Tuesday');
  expect(en.approvals.since(1, '2026-12-24T07:00:00Z')).toBe('1 expense · waiting since today');
});

it('compares the month with the one before', () => {
  const compared = (now: number, before: number) =>
    en.home.compared(aed(now), aed(before), '2026-11');
  expect(compared(321400, 200000)).toBe('AED 1,214 more than by this day in November.');
  expect(compared(150000, 200000)).toBe('AED 500 less than by this day in November.');
  expect(compared(200050, 200000)).toBe('As much as by this day in November.');
  expect(compared(5000, 0)).toBe('Nothing had been spent by this day in November.');
});

it('says each rule with its values', () => {
  expect(spoken(en.rules.sentence('receipt_missing', { above: aed(5000) }))).toBe(
    'Above AED 50.00 a receipt is needed.',
  );
  expect(
    spoken(en.rules.sentence('closed_day', { weekend: true, holidays: true }, ['Hotel', 'Taxi'])),
  ).toBe('Spending on weekends and public holidays is pointed out, except for: Hotel and Taxi.');
  expect(spoken(en.rules.sentence('too_old', { days: 1 }))).toBe('A receipt may be 1 day old.');
  expect(spoken(en.rules.sentence('category_blocked', {}, []))).toBe(
    'The company does not pay for: nothing yet.',
  );
});

it('says how a budget will end', () => {
  const ends = (likely: number) =>
    en.budgets.outlook('over', aed(6000000), aed(300000), aed(likely));
  expect(ends(6480000)).toBe('Will probably end AED 4,800 over the limit.');
  expect(
    en.budgets.meterAloud('Strategy', aed(4760000), aed(6000000), aed(320000), aed(920000)),
  ).toBe('Strategy: 47,600 of 60,000 dirhams spent, 3,200 submitted, 9,200 left');
});

it('counts people and claims of a payment', () => {
  expect(en.payments.readyLine(12, 9)).toBe('12 claims of 9 people');
  expect(en.payments.readyLine(1, 1)).toBe('1 claim of 1 person');
  expect(ar.payments.readyLine(2, 1)).not.toMatch(/undefined|NaN/);
});
