import type { Schema } from '@/api/types';

type VatLine = Schema<'VatLine'>;
type QuarterSums = Schema<'QuarterSums'>;
export type VatReason = Schema<'VatReason'>;

/** The parts of the bar: together they are all the VAT on the receipts of the quarter. */
export const partsOf = (sums: QuarterSums) =>
  [
    { status: 'recoverable', tally: sums.reclaimed },
    { status: 'blocked', tally: sums.blocked },
    { status: 'evidence_missing', tally: sums.evidenceMissing },
    { status: 'review', tally: sums.review },
  ] as const;

/** The quarters beside this one. The list comes with the newest first. */
export function quartersAround(all: readonly QuarterSums[], quarter: string) {
  const at = all.findIndex((one) => one.quarter === quarter);
  return {
    before: (at >= 0 ? all[at + 1]?.quarter : undefined) ?? null,
    after: (at > 0 ? all[at - 1]?.quarter : undefined) ?? null,
  };
}

/** What can be asked for: the shop can write a better invoice. */
const missing = new Set<VatReason['code']>([
  'not_a_tax_invoice',
  'trn_missing',
  'trn_wrong',
  'vat_not_shown',
  'vat_sum_wrong',
  'full_invoice_needed',
]);

export const proofMissing = (line: Pick<VatLine, 'vat'>): VatReason[] =>
  line.vat.status === 'evidence_missing'
    ? line.vat.reasons.filter((one) => missing.has(one.code))
    : [];

/**
 * Which decision a person may take about this line. `decide`: the rules leave it to a person. `overrule`: it stands on our own reading
 * of the law, so finance may see it differently. Never against a law or without the proof, and never in the shared company.
 */
export function decisionOf(
  line: Pick<VatLine, 'vat' | 'demoShared'>,
): 'decide' | 'overrule' | 'decided' | null {
  if (line.demoShared) return null;
  if (line.vat.decision) return 'decided';
  if (line.vat.status === 'review') return 'decide';
  const against = line.vat.reasons.filter((one) => one.code !== 'evidence_ok');
  const open = line.vat.status === 'recoverable' || line.vat.status === 'blocked';
  return open && against.length > 0 && against.every((one) => one.basis === 'judgement')
    ? 'overrule'
    : null;
}

/** Whether the page has to say that nobody has checked our reading of the law. */
export const isOwnReading = (reasons: readonly VatReason[]) =>
  reasons.some((one) => one.basis === 'judgement');
