import type { components } from './schema';

/** Every schema of the contract by its name: Schema<'Claim'>. The ones that many files need have a short name below. */
export type Schema<Name extends keyof components['schemas']> = components['schemas'][Name];

export type Me = Schema<'Me'>;
export type Role = Schema<'Role'>;
export type Permission = Schema<'Permission'>;
export type PersonRef = Schema<'PersonRef'>;
export type LocalText = Schema<'LocalText'>;
/** A whole number of the smallest unit with its currency: { amount: 46200, currency: 'AED' } is 462 dirhams. */
export type Money = Schema<'Money'>;
export type Tally = Schema<'Tally'>;
export type Config = Schema<'Config'>;
export type Reference = Schema<'Reference'>;
export type Category = Schema<'Category'>;
export type Home = Schema<'Home'>;

export type Receipt = Schema<'Receipt'>;
export type Reading = Schema<'Reading'>;
export type SampleId = Schema<'SampleId'>;
export type Expense = Schema<'Expense'>;
export type ExpenseFields = Schema<'ExpenseFields'>;
export type ExpenseCheck = Schema<'ExpenseCheck'>;
export type ExpenseUpdate = Schema<'ExpenseUpdate'>;
export type ExpenseSummary = Schema<'ExpenseSummary'>;
export type NewExpense = Schema<'NewExpense'>;
export type Finding = Schema<'Finding'>;
export type Vat = Schema<'Vat'>;

export type Claim = Schema<'Claim'>;
export type ClaimSummary = Schema<'ClaimSummary'>;
export type ClaimState = Schema<'ClaimState'>;
export type ClaimAction = Schema<'ClaimAction'>;
export type HistoryEntry = Schema<'HistoryEntry'>;

export type ProblemCode = Schema<'ProblemCode'>;
export type FieldProblem = Schema<'FieldProblem'>;
