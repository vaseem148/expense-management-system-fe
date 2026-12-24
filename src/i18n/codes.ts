import type { components } from '@/api/schema';

/** The codes of the contract that the app turns into words. A new code there does not compile here until it has its words. */
type Schemas = components['schemas'];

export type Role = Schemas['Role'];
export type Grade = Schemas['Grade'];
export type Severity = Schemas['Severity'];
export type ClaimState = Schemas['ClaimState'];
export type PaymentState = Schemas['PaymentState'];
export type TransactionState = Schemas['TransactionState'];
export type RepaymentState = Schemas['RepaymentState'];
export type VatStatus = Schemas['VatStatus'];
export type InvoiceKind = Schemas['InvoiceKind'];
export type PaidWith = Schemas['PaidWith'];
export type LimitPer = Schemas['LimitPer'];
export type RuleCode = Schemas['RuleCode'];
export type RuleSettings = Schemas['RuleSettings'];
export type FindingCode = Schemas['FindingCode'];
export type Finding = Pick<Schemas['Finding'], 'code' | 'severity' | 'details'>;
export type FindingDetails = Finding['details'];
export type VatReason = Schemas['VatReason'];
export type VatReasonCode = VatReason['code'];
export type MatchReason = Schemas['MatchReason'];
export type MatchReasonCode = MatchReason['code'];
export type ProblemCode = Schemas['ProblemCode'];
export type ProblemDetails = NonNullable<Schemas['Problem']['details']>;
export type FieldCode = Schemas['FieldProblem']['code'];
export type HistoryKind = Schemas['HistoryEntry']['kind'];
export type ActivityKind = Schemas['ActivityKind'];
export type ReadingEngine = Schemas['Reading']['engine'];
export type ReadingFallback = NonNullable<Schemas['Reading']['fallback']>;
export type CategoryWhy = Schemas['CategorySuggestion']['why'];
export type Outlook = Schemas['Budget']['outlook'];
export type Scope = Schemas['MonthSummary']['scope'];
