import type { Claim, Expense, Finding } from '@/api/types';

export type Odd = {
  expense: Expense;
  finding: Finding;
  /** What the person wrote about this expense. Given once, at its most serious finding. */
  answer: string | null;
};

const weight = { stop: 0, warn: 1, inform: 2 };

/** Everything the rules say about a claim, the most serious first, then in the order of the receipts. */
export function oddOf(claim: Pick<Claim, 'expenses'>): Odd[] {
  return claim.expenses
    .flatMap((expense) => {
      const findings = [...expense.findings].sort(
        (a, b) => weight[a.severity] - weight[b.severity],
      );
      return findings.map((finding, at): Odd => ({
        expense,
        finding,
        answer: at === 0 && expense.justification ? expense.justification : null,
      }));
    })
    .sort((a, b) => weight[a.finding.severity] - weight[b.finding.severity]);
}
