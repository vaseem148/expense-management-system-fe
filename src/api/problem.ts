import type { FieldProblem, ProblemCode, Schema } from './types';

/** What never came from the server: there was no way to it, or it did not answer in time (or something else answered). */
export type OwnCode = 'no_network' | 'no_answer';
export type FailureCode = ProblemCode | OwnCode;
export type ProblemDetails = NonNullable<Schema<'Problem'>['details']>;

/** Why something did not work, for the server's refusals as well as for lost connections. src/i18n makes the sentence. */
export class Problem extends Error {
  readonly code: FailureCode;
  readonly status: number;
  readonly details: ProblemDetails;
  readonly errors: FieldProblem[];
  readonly requestId: string | undefined;

  constructor(
    code: FailureCode,
    more: {
      status?: number;
      details?: ProblemDetails;
      errors?: FieldProblem[];
      requestId?: string;
    } = {},
  ) {
    super(code);
    this.name = 'Problem';
    this.code = code;
    this.status = more.status ?? 0;
    this.details = more.details ?? {};
    this.errors = more.errors ?? [];
    this.requestId = more.requestId;
  }

  /** Nobody said no: the same request may work in a moment, and it may even have worked already. */
  get open(): boolean {
    return this.code === 'no_network' || this.code === 'no_answer' || this.status >= 500;
  }
}

/** Turns the body of a refused request into a Problem. Whatever is not in the shape of the contract comes from a proxy in between. */
export function problemFrom(status: number, body: unknown): Problem {
  if (typeof body === 'object' && body !== null && 'code' in body && 'title' in body) {
    const given = body as Schema<'Problem'>;
    if (codes.has(given.code)) return new Problem(given.code, { ...given, status });
  }
  if (status === 401) return new Problem('signed_out', { status });
  if (status === 404) return new Problem('not_found', { status });
  if (status === 413) return new Problem('too_large', { status });
  if (status === 429) return new Problem('too_many_requests', { status });
  return new Problem('no_answer', { status });
}

export const asProblem = (error: unknown): Problem =>
  error instanceof Problem ? error : new Problem('no_answer');

// A record, so that the compiler complains when the contract has a new code.
const every: Record<ProblemCode, true> = {
  bad_request: true,
  signed_out: true,
  wrong_credentials: true,
  forbidden: true,
  demo_shared: true,
  not_found: true,
  stale: true,
  wrong_state: true,
  own_claim: true,
  already_claimed: true,
  already_matched: true,
  receipt_in_use: true,
  stopped_by_rules: true,
  justification_needed: true,
  empty_claim: true,
  iban_missing: true,
  email_taken: true,
  manager_needed: true,
  last_admin: true,
  demo_off: true,
  too_large: true,
  wrong_media: true,
  invalid: true,
  unreadable_file: true,
  key_reused: true,
  too_many_requests: true,
  internal: true,
  database_down: true,
};
const codes: ReadonlySet<string> = new Set(Object.keys(every));
