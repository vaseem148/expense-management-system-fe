import type { Schema } from '@/api/types';
import { t } from '@/i18n/texts';

type Transaction = Schema<'Transaction'>;

/** "19 Dec · Layla Mansour": the person only where somebody else reads it. */
export const noteOf = (payment: Transaction, everybody: boolean): string =>
  [t.day(payment.happenedOn), ...(everybody ? [t.pick(payment.card.holder.name)] : [])].join(' · ');

/** What the bank took for a payment in another currency, with its fee. */
export const billedOf = (payment: Transaction): string | null =>
  payment.amount.currency === 'AED' ? null : t.cards.foreign(payment.billed, payment.fee);
