import type { Claim, Expense, Schema } from '@/api/types';

type Approval = Schema<'Approval'>;
type Budget = Schema<'Budget'>;

/** Since when a claim waits. */
const since = (item: Approval) => item.claim.submittedAt ?? item.claim.createdAt;
const longestFirst = (a: Approval, b: Approval) =>
  since(a) < since(b) ? -1 : since(a) > since(b) ? 1 : 0;

export type Inbox = {
  /** Nothing stops or warns: they can be approved together. */
  clean: Approval[];
  /** These need a head. The longest waiting stands first. */
  odd: Approval[];
  /** Both, in the order in which they stand on the page. */
  order: string[];
};

/** `decided`: claims that were just decided here. The server may still list them for a moment. */
export function sortInbox(
  items: readonly Approval[],
  decided: ReadonlySet<string> = new Set(),
): Inbox {
  const here = items.filter((item) => !decided.has(item.claim.id)).sort(longestFirst);
  const clean = here.filter((item) => item.clean);
  const odd = here.filter((item) => !item.clean);
  return { clean, odd, order: [...clean, ...odd].map((item) => item.claim.id) };
}

/** Where a decider begins on a wide screen: at the first claim that needs a head. */
export function firstOf(inbox: Inbox): string | null {
  return inbox.odd[0]?.claim.id ?? inbox.clean[0]?.claim.id ?? null;
}

/** One further or one back; stays at the ends. */
export function step(order: readonly string[], at: string | null, by: 1 | -1): string | null {
  const here = at === null ? -1 : order.indexOf(at);
  if (here < 0) return order[0] ?? null;
  return order[here + by] ?? order[here] ?? null;
}

/** The claim that comes after `id` has been decided: the next one on the page, at the end the first that is left. */
export function comesNext(order: readonly string[], id: string): string | null {
  const here = order.indexOf(id);
  const left = order.filter((other) => other !== id);
  return (here >= 0 ? order[here + 1] : undefined) ?? left[0] ?? null;
}

/** First and last day of the receipts, for "3 expenses, 12 to 21 Dec". */
export function daysOf(expenses: readonly Pick<Expense, 'spentOn'>[]): [string, string] | null {
  const days = expenses.map((expense) => expense.spentOn).sort();
  return days.length ? [days[0]!, days[days.length - 1]!] : null;
}

/** The month that a claim weighs on most: its budget is shown beside the decision. */
export function monthOf(claim: Pick<Claim, 'expenses'>): string | null {
  const months = new Map<string, number>();
  for (const expense of claim.expenses) {
    const month = expense.spentOn.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + expense.amountAed.amount);
  }
  const heaviest = [...months].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0];
  return heaviest?.[0] ?? null;
}

/**
 * How much of the submitted part of a budget is this claim. Only what was paid with own money: a card payment counts as spent
 * from the day of the bank, whatever happens to the claim.
 */
export function shareOf(
  claim: Pick<Claim, 'expenses'>,
  budget: Pick<Budget, 'month' | 'committed'>,
) {
  const own = claim.expenses
    .filter((e) => e.paidWith === 'own_money' && e.spentOn.startsWith(budget.month))
    .reduce((sum, e) => sum + e.amountAed.amount, 0);
  const mine = Math.min(own, budget.committed.amount);
  return { mine, others: budget.committed.amount - mine };
}

/** What happened to a claim that was no longer there to decide: the last step of its history that somebody else took. */
export function whoWasQuicker(claim: Pick<Claim, 'history'>, me: string) {
  const deciding = new Set([
    'manager_approved',
    'finance_approved',
    'changes_requested',
    'rejected',
    'withdrawn',
  ]);
  for (let at = claim.history.length - 1; at >= 0; at -= 1) {
    const entry = claim.history[at]!;
    if (deciding.has(entry.kind)) return entry.by?.id === me ? null : entry;
  }
  return null;
}

/** Whether this is the step of finance, and which manager said yes before. */
export function managerWhoApproved(claim: Pick<Claim, 'history'>) {
  for (let at = claim.history.length - 1; at >= 0; at -= 1) {
    const entry = claim.history[at]!;
    if (entry.kind === 'manager_approved') return entry;
    if (entry.kind === 'submitted') return null;
  }
  return null;
}
