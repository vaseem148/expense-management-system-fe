import type { Schema } from '@/api/types';

import { decisionOf, partsOf, proofMissing, quartersAround } from './vat';

type VatLine = Schema<'VatLine'>;
const reason = (code: string, basis = 'law') => ({ code, basis, article: null });
const line = (status: string, reasons: object[], more: object = {}) =>
  ({ demoShared: false, ...more, vat: { status, reasons, decision: null } }) as unknown as VatLine;

it('lets a person decide only what the law leaves open', () => {
  expect(decisionOf(line('review', [reason('mixed_use', 'judgement')]))).toBe('decide');
  expect(
    decisionOf(line('recoverable', [reason('evidence_ok'), reason('travel_need', 'judgement')])),
  ).toBe('overrule');
  expect(decisionOf(line('recoverable', [reason('evidence_ok')]))).toBeNull();
  expect(decisionOf(line('blocked', [reason('entertainment')]))).toBeNull();
  expect(
    decisionOf(line('blocked', [reason('entertainment'), reason('mixed_use', 'judgement')])),
  ).toBeNull();
  expect(decisionOf(line('evidence_missing', [reason('trn_missing', 'judgement')]))).toBeNull();
  expect(
    decisionOf(line('review', [reason('mixed_use', 'judgement')], { demoShared: true })),
  ).toBeNull();
  const decided = line('recoverable', [reason('decided', 'judgement')]);
  decided.vat.decision = { decision: 'reclaim' } as VatLine['vat']['decision'];
  expect(decisionOf(decided)).toBe('decided');
});

it('asks only for what the shop can still give', () => {
  const codes = (one: VatLine) => proofMissing(one).map((given) => given.code);
  expect(codes(line('evidence_missing', [reason('trn_missing'), reason('vat_not_shown')]))).toEqual(
    ['trn_missing', 'vat_not_shown'],
  );
  expect(codes(line('evidence_missing', [reason('cash_above_limit')]))).toEqual([]);
  expect(codes(line('blocked', [reason('trn_missing')]))).toEqual([]);
});

const quarter = (name: string) => ({ quarter: name }) as Schema<'QuarterSums'>;

it('steps through the quarters that exist', () => {
  const all = ['2026-Q4', '2026-Q3', '2026-Q2'].map(quarter);
  expect(quartersAround(all, '2026-Q4')).toEqual({ before: '2026-Q3', after: null });
  expect(quartersAround(all, '2026-Q3')).toEqual({ before: '2026-Q2', after: '2026-Q4' });
  expect(quartersAround(all, '2026-Q2')).toEqual({ before: null, after: '2026-Q3' });
  expect(quartersAround(all, '2025-Q1')).toEqual({ before: null, after: null });
});

it('has a part for every sum of the quarter', () => {
  const tally = (count: number) => ({ count, total: { amount: count * 100, currency: 'AED' } });
  const sums = {
    reclaimed: tally(1),
    blocked: tally(2),
    evidenceMissing: tally(3),
    review: tally(4),
  };
  expect(partsOf(sums as unknown as Schema<'QuarterSums'>).map((one) => one.tally.count)).toEqual([
    1, 2, 3, 4,
  ]);
});
