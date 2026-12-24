import type { Schema } from '@/api/types';

type Payable = Schema<'Payable'>;

/** Everybody whose claims can go into a payment now. The others are shown with their reason. */
export const canBePaid = (people: readonly Payable[]) =>
  people.filter((one) => one.problem === null);

export const claimsOf = (people: readonly Payable[]): string[] =>
  people.flatMap((one) => one.claims.map((given) => given.claim.id));

/**
 * What a payment with only these claims would come to. Private spending is kept back per person, never more than the person gets;
 * the server counts again when the payment is made.
 */
export function sumOf(people: readonly Payable[], chosen: ReadonlySet<string>) {
  let claims = 0;
  let persons = 0;
  let net = 0;
  for (const one of canBePaid(people)) {
    const mine = one.claims.filter((given) => chosen.has(given.claim.id));
    if (mine.length === 0) continue;
    const gross = mine.reduce((sum, given) => sum + given.payable.amount, 0);
    claims += mine.length;
    persons += 1;
    net += gross - Math.min(one.deducted.amount, gross);
  }
  return { claims, persons, net };
}

/** The first day on which the bank can have paid: the day in Dubai on which the payment was made. */
export const dayInDubai = (moment: string): string =>
  new Date(Date.parse(moment) + 4 * 3_600_000).toISOString().slice(0, 10);
