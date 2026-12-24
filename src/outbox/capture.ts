import type { FailureCode, ProblemDetails } from '@/api/problem';
import type { Category, ExpenseFields, FieldProblem, Money, Receipt, SampleId } from '@/api/types';

/** Into which claim a receipt goes. */
export type ClaimChoice =
  /** The newest draft; when there is none, a new claim with this title. */
  | { kind: 'newest'; title: string }
  | { kind: 'one'; id: string; title: string }
  /** A claim that does not exist yet. Receipts with the same key go into the same one. */
  | { kind: 'new'; key: string; title: string }
  | { kind: 'none' };

/** What the person typed or confirmed. It wins over what was read. */
export type Edits = Partial<Omit<Fields, 'invoice'>> & {
  invoice?: Partial<ExpenseFields['invoice']>;
};

/** The form: an expense in which the day and the amount may still be missing. */
export type Fields = Omit<ExpenseFields, 'spentOn' | 'amount' | 'receiptId'> & {
  spentOn: string | null;
  amount: Money | null;
};

/** A picture on the device. The phone has a path to it, the browser the bytes themselves. */
export type LocalFile = { name: string; type: string; size: number; uri?: string; blob?: Blob };

export type Refusal = {
  step: Exclude<Step, 'rest'>;
  code: FailureCode;
  details: ProblemDetails;
  errors: FieldProblem[];
};

/**
 * One receipt on its way. Everything about it lies on the device before anything is sent, with ids and keys that were made here: so it can be
 * sent again after a lost answer, a reload or a closed app, and still arrives once.
 */
export type Capture = {
  /** Also the id of the receipt on the server. */
  id: string;
  /** Whose it is. Somebody else who signs in on this device neither sees nor sends it. */
  owner: string;
  capturedAt: string;
  sample: SampleId | null;
  picture: { name: string; type: string; size: number } | null;
  edits: Edits;
  claim: ClaimChoice;
  /** `hold`: a page is still working on it. `save`: make the expense of it. `gone`: throw it away, also on the server. */
  wish: 'hold' | 'save' | 'gone';
  /** The page that shows it, while there is one. */
  page: string | null;
  /** The last answer of the server about the receipt. */
  receipt: Receipt | null;
  expenseId: string;
  /** The version of the expense as soon as the server has it. */
  version: number | null;
  refused: Refusal | null;
};

export type Step = 'upload' | 'look' | 'create' | 'claim' | 'finish' | 'drop' | 'rest';

/** What the receipt needs next. `rest`: nothing before the person (or the network) does something. */
export function nextStep(item: Capture, category: CategoryOf): Step {
  if (item.wish === 'gone') return item.refused?.step === 'drop' ? 'rest' : 'drop';
  if (item.refused) return 'rest';
  if (!item.receipt) return 'upload';
  if (isBeingRead(item)) return 'look';
  if (item.wish === 'hold') return 'rest';
  if (item.version === null) return isReady(fieldsOf(item, category)) ? 'create' : 'rest';
  return item.claim.kind === 'none' ? 'finish' : 'claim';
}

export const isBeingRead = ({ receipt }: Pick<Capture, 'receipt'>): boolean =>
  receipt?.state === 'waiting' || receipt?.state === 'reading';

/** It is saved, but without a day and an amount no expense can be made of it: the person has to fill them in. */
export const needsPerson = (item: Capture, category: CategoryOf): boolean =>
  item.wish === 'save' && nextStep(item, category) === 'rest' && !item.refused;

export type CategoryOf = (id: string | null | undefined) => Category | null;

/** What will be saved: typed before read, read before empty. */
export function fieldsOf(
  { receipt, edits }: Pick<Capture, 'receipt' | 'edits'>,
  category: CategoryOf,
): Fields {
  const read = receipt?.reading;
  const categoryId = edits.categoryId ?? read?.category?.categoryId ?? null;
  return {
    merchant: edits.merchant ?? read?.merchant?.value ?? '',
    spentOn: edits.spentOn !== undefined ? edits.spentOn : (read?.spentOn?.value ?? null),
    amount: edits.amount !== undefined ? edits.amount : (read?.total?.value ?? null),
    categoryId,
    purpose: edits.purpose ?? '',
    paidWith: edits.paidWith ?? 'own_money',
    paidInCash: edits.paidInCash ?? read?.paidInCash ?? false,
    units: edits.units ?? unitsRead(receipt, category(categoryId)),
    attendees: edits.attendees ?? '',
    invoice: {
      kind: edits.invoice?.kind ?? read?.invoiceKind ?? 'none',
      number: edits.invoice?.number ?? read?.invoiceNumber?.value ?? '',
      trn: edits.invoice?.trn ?? read?.trn?.value ?? '',
      vat: edits.invoice?.vat !== undefined ? edits.invoice.vat : (read?.vat?.value ?? null),
    },
    justification: edits.justification ?? '',
  };
}

/** A hotel bill says how many nights: "2 x Deluxe room". How many people sat at a table no receipt says. */
function unitsRead(receipt: Receipt | null, category: Category | null): number {
  if (category?.unit !== 'night') return 1;
  return receipt?.reading?.lines.find((line) => line.quantity)?.quantity ?? 1;
}

type Ready = Fields & { spentOn: string; amount: Money };

export const isReady = (fields: Fields): fields is Ready =>
  fields.spentOn !== null && fields.amount !== null && fields.amount.amount > 0;

export type ReadField = 'merchant' | 'spentOn' | 'amount' | 'vat' | 'trn' | 'number';

/** What was read but not for certain, as long as the person has not looked at it. */
export function unsureOf({ receipt, edits }: Pick<Capture, 'receipt' | 'edits'>): Set<ReadField> {
  const read = receipt?.reading;
  const unsure = new Set<ReadField>();
  if (!read) return unsure;
  const doubt = (name: ReadField, found: { sure: boolean } | null, typed: unknown) => {
    if (found && !found.sure && typed === undefined) unsure.add(name);
  };
  doubt('merchant', read.merchant, edits.merchant);
  doubt('spentOn', read.spentOn, edits.spentOn);
  doubt('amount', read.total, edits.amount);
  doubt('vat', read.vat, edits.invoice?.vat);
  doubt('trn', read.trn, edits.invoice?.trn);
  doubt('number', read.invoiceNumber, edits.invoice?.number);
  return unsure;
}

/** Shop, day and amount are on every receipt. What of them is not known has to be typed. */
export function missingOf(fields: Fields): ReadField[] {
  const missing: ReadField[] = [];
  if (!fields.merchant.trim()) missing.push('merchant');
  if (!fields.spentOn) missing.push('spentOn');
  if (!fields.amount?.amount) missing.push('amount');
  return missing;
}

/** Puts new edits over the ones from before; the parts of the invoice one by one. */
export const merge = (before: Edits, more: Edits): Edits => ({
  ...before,
  ...more,
  ...(before.invoice || more.invoice ? { invoice: { ...before.invoice, ...more.invoice } } : null),
});
