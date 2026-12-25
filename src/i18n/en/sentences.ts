import type {
  ActivityKind,
  FieldCode,
  Finding,
  FindingCode,
  FindingDetails,
  HistoryKind,
  MatchReason,
  MatchReasonCode,
  ProblemCode,
  ProblemDetails,
  RuleCode,
  VatReason,
  VatReasonCode,
  VatStatus,
} from '../codes';
import { formatsOf, type LocalText, type Money } from '../format';

const f = formatsOf('en');

/** What a sentence about a finding has to know beside the finding itself. */
export type FindingAbout = {
  /** The category of the expense, as the reference list has it. */
  category?: { code: string; name: LocalText } | null;
  merchant?: string;
  /** Who spent the money, when somebody else reads the sentence. Without it the reader is that person. */
  owner?: LocalText | null;
};

/** A number that the server left out: better a gap in the sentence than a wrong number. */
const money = (sum: Money | undefined) => (sum ? f.money(sum) : '…');
const things = (count: number, one: string, many: string) =>
  `${f.number(count)} ${count === 1 ? one : many}`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The categories as one speaks of them. `cost` can be said of those that are counted: "Your taxis cost about ...". */
const spokenCategories: Record<string, { name: string; counted?: boolean }> = {
  client_meal: { name: 'client meals', counted: true },
  travel_meal: { name: 'meals on a trip', counted: true },
  hotel: { name: 'hotels', counted: true },
  flight: { name: 'flights', counted: true },
  taxi: { name: 'taxis', counted: true },
  fuel_parking: { name: 'fuel and parking' },
  software: { name: 'software' },
  office: { name: 'office supplies' },
  equipment: { name: 'equipment' },
  phone: { name: 'phone and internet' },
  training: { name: 'courses', counted: true },
  team_event: { name: 'team events', counted: true },
  government_fee: { name: 'government fees', counted: true },
  fine: { name: 'fines', counted: true },
};
const speak = (category: FindingAbout['category']): { name: string; counted?: boolean } =>
  category
    ? (spokenCategories[category.code] ?? { name: f.pick(category.name) })
    : { name: 'this category' };

type Said = { title: string; text: string };

const missingField = {
  merchant: 'the shop',
  category: 'the category',
  purpose: 'what it was for',
  attendees: 'who was there',
  units: 'how many',
} satisfies Record<NonNullable<FindingDetails['fields']>[number], string>;

const findings: Record<
  FindingCode,
  (details: FindingDetails, about: FindingAbout, finding: Finding) => Said
> = {
  over_limit: (d, about) => {
    const what = capital(speak(about.category).name);
    const units = d.units ?? 1;
    const several = units > 1;
    const text = {
      expense: `${what} may cost ${money(d.limit)}, this is ${money(d.amount)}.`,
      day: `${what} may cost ${money(d.limit)} a day, that day it was ${money(d.amount)}.`,
      person: several
        ? `${what} may cost ${money(d.limitEach)} per person, for ${units} people ${money(d.limit)}. This is ${money(d.amount)}.`
        : `${what} may cost ${money(d.limitEach ?? d.limit)} per person, this is ${money(d.amount)}.`,
      night: several
        ? `${what} may cost ${money(d.limitEach)} per night, for ${units} nights ${money(d.limit)}. This is ${money(d.amount)}.`
        : `${what} may cost ${money(d.limitEach ?? d.limit)} per night, this is ${money(d.amount)}.`,
    }[d.per ?? 'expense'];
    const whose = about.owner ? `${f.firstName(about.owner)}’s` : 'your';
    return { title: `${money(d.over)} above ${whose} limit.`, text };
  },
  receipt_missing: (d) => ({
    title: 'A receipt is missing.',
    text: `Above ${money(d.limit)} one is needed.`,
  }),
  category_blocked: (_, about) => ({
    title: `The company does not pay for ${speak(about.category).name}.`,
    text: about.owner ? '' : 'Take it out of the claim.',
  }),
  closed_day: (d, about, { severity }) => {
    const day = d.day ? f.fullDay(d.day) : 'This day';
    return {
      title: d.holiday
        ? `${day} is a public holiday (${f.pick(d.holiday)}).`
        : `${day} is a weekend.`,
      text: about.owner || severity === 'inform' ? '' : 'Say what you worked on.',
    };
  },
  too_old: (d) => ({
    title: `This receipt is ${things(d.days ?? 0, 'day', 'days')} old.`,
    text: `We take them for ${things(d.maxDays ?? 0, 'day', 'days')}.`,
  }),
  duplicate_receipt: (d, about) => {
    if (!d.other)
      return {
        title: 'This receipt is already in another claim.',
        text: d.otherPerson ? 'Somebody else handed it in.' : '',
      };
    const same = {
      same_file: 'The same file',
      same_picture: 'The same picture',
      same_invoice: 'The same invoice number',
      same_purchase: 'The same shop, day and amount',
      person: 'The same receipt',
      company: 'The same receipt',
    }[d.basis ?? 'same_file'];
    const claim = d.other.claimNumber ? `, in claim ${d.other.claimNumber}` : '';
    return {
      title: about.owner
        ? `${f.firstName(about.owner)} claimed this receipt before.`
        : 'You claimed this receipt before.',
      text: `${same}: ${d.other.merchant ? f.safe(d.other.merchant) : 'no shop'}, ${money(d.other.amount)}, ${f.day(d.other.spentOn)}${claim}.`,
    };
  },
  paid_by_card: (d) => ({
    title: 'This was paid with a company card, so there is nothing to pay back.',
    text: d.amount && d.day ? `The card paid ${money(d.amount)} on ${f.day(d.day)}.` : '',
  }),
  split_purchase: (d, about) => {
    const shop = about.merchant ? `from ${f.safe(about.merchant)}` : 'from one shop';
    const span = (d.days ?? 1) <= 1 ? 'on one day' : `within ${d.days} days`;
    const whose = about.owner ? 'the' : 'your';
    return {
      title: `${things(d.count ?? 0, 'receipt', 'receipts')} ${shop} ${span} make ${money(d.total)}.`,
      text: `Together they are above ${whose} limit of ${money(d.limit)}.`,
    };
  },
  unusual_amount: (d, about) => {
    const { name, counted } = speak(about.category);
    const usual = money(d.usual);
    const now = money(d.amount);
    const company = d.basis === 'company';
    if (counted) {
      const whose = company ? 'Here' : about.owner ? `${f.firstName(about.owner)}’s` : 'Your';
      return {
        title: 'Much more than usual.',
        text: `${whose} ${name} cost about ${usual}, this one ${now}.`,
      };
    }
    const who = company
      ? 'people here usually pay'
      : about.owner
        ? `${f.firstName(about.owner)} usually pays`
        : 'you usually pay';
    return {
      title: 'Much more than usual.',
      text: `For ${name} ${who} about ${usual}, this time ${now}.`,
    };
  },
  incomplete: (d) => {
    const missing = (d.fields ?? []).map((field) => missingField[field]);
    if (missing.length === 1) return { title: `${capital(missing[0]!)} is missing.`, text: '' };
    return {
      title: `${missing.length || 'Some'} things are missing.`,
      text: missing.length ? `${capital(f.list(missing))}.` : '',
    };
  },
};

const severityWord = { stop: 'Stops', warn: 'To check', inform: 'Good to know' };

/** What the button beside a finding does. Nothing where nothing can be done. */
const findingButtons: Record<FindingCode, string | null> = {
  over_limit: 'Say why',
  receipt_missing: 'Add the receipt',
  category_blocked: 'Take it out',
  closed_day: 'Say why',
  too_old: 'Say why',
  duplicate_receipt: 'Show the first one',
  paid_by_card: 'Pin to the payment',
  split_purchase: 'Say why',
  unusual_amount: 'Say why',
  incomplete: 'Fill it in',
};

const vatReasons: Record<VatReasonCode, (reason: VatReason) => string> = {
  evidence_ok: () => 'The tax invoice has everything that is needed.',
  not_a_tax_invoice: () => 'There is no tax invoice for it.',
  trn_missing: () => 'The TRN of the shop is not on the receipt.',
  trn_wrong: () => 'The TRN on the receipt does not have 15 digits.',
  vat_not_shown: () => 'The receipt does not show the VAT as an amount.',
  vat_sum_wrong: (r) =>
    r.expected && r.found
      ? `The VAT does not add up: 5% would be ${money(r.expected)}, the receipt says ${money(r.found)}.`
      : 'The VAT on the receipt is not 5% of the sum.',
  full_invoice_needed: (r) =>
    `Above ${money(r.limit)} a simplified invoice is not enough, it has to be a full one.`,
  cash_above_limit: (r) =>
    `It was paid in cash. Above ${money(r.limit)} such VAT is not given back since 1 January 2027.`,
  entertainment: () => 'Entertaining guests is not given back.',
  staff_benefit: () => 'It was for the personal benefit of employees.',
  exempt_transport: () => 'Local transport of passengers carries no VAT.',
  zero_rated: () => 'International transport carries 0% VAT.',
  outside_scope: () => 'Public fees and fines carry no VAT.',
  foreign_supplier: () => 'The supplier is outside the UAE, so there is no UAE VAT on it.',
  travel_need: () => 'A hotel or a meal on a business trip counts as work, not as entertainment.',
  mixed_use: () => 'It may be partly private, so finance has to look.',
  recipient_unchecked: () => 'A full invoice has to name our company. Nobody has looked yet.',
  decided: () => 'Finance has decided this.',
};

const problems: Record<
  ProblemCode | 'no_network' | 'no_answer',
  (details: ProblemDetails) => string
> = {
  no_network: () => 'No network. Try again when you are online.',
  no_answer: () => 'The server did not answer. Try again.',
  bad_request: () => 'The server did not understand this. Load the page again.',
  signed_out: () => 'You were signed out. Sign in again.',
  wrong_credentials: () => 'Email or password is not right.',
  forbidden: () => 'This is not open to you.',
  demo_shared: () => 'This belongs to the shared company, so you can look but not change it.',
  not_found: () => 'This does not exist any more, or it was never yours to see.',
  stale: () => 'Somebody was faster. You see the new state now.',
  wrong_state: () => 'This is no longer possible. You see the new state now.',
  own_claim: () => 'This is your own claim. Somebody else decides about it.',
  already_claimed: (d) =>
    (d.expenseIds?.length ?? 1) === 1
      ? 'This expense is already in another claim.'
      : `${d.expenseIds?.length} of these expenses are already in another claim.`,
  already_matched: () => 'This receipt was just pinned to another payment.',
  receipt_in_use: () => 'This receipt already belongs to an expense.',
  stopped_by_rules: (d) =>
    `The rules stop ${things(d.count ?? d.expenseIds?.length ?? 1, 'expense', 'expenses')} of this claim.`,
  justification_needed: (d) => {
    const count = d.count ?? d.expenseIds?.length ?? 1;
    return `${things(count, 'expense needs', 'expenses need')} a sentence that says why.`;
  },
  empty_claim: () => 'This claim is empty. Add a receipt or move expenses here.',
  iban_missing: (d) => {
    const count = d.personIds?.length ?? 1;
    return `${things(count, 'person has', 'people have')} no bank account on file.`;
  },
  email_taken: () => 'Somebody else has this email.',
  manager_needed: (d) =>
    `${things(d.count ?? 1, 'person reports', 'people report')} to this person. Choose who takes over.`,
  last_admin: () => 'There must be at least one administrator.',
  demo_off: () => 'The demo is switched off here. Sign in with an email.',
  too_large: (d) =>
    d.limit ? `This is too big. The limit is ${f.megabytes(d.limit)}.` : 'This is too big.',
  wrong_media: () => 'We cannot open this kind of file. We need a picture or a PDF.',
  invalid: () => 'Something is not right yet. Look at the marked fields.',
  unreadable_file: (d) =>
    d.limit
      ? `This PDF has too many pages. The limit is ${d.limit}.`
      : 'This file cannot be opened. It may be broken or locked with a password.',
  key_reused: () => 'This was sent already. Load the page again.',
  too_many_requests: (d) => {
    const seconds = d.seconds ?? 60;
    const wait =
      seconds < 60
        ? things(seconds, 'second', 'seconds')
        : things(Math.ceil(seconds / 60), 'minute', 'minutes');
    return `Too many tries. Wait ${wait}, then try again.`;
  },
  internal: () => 'Something broke on our side. Try again.',
  database_down: () => 'The database does not answer. Try again in a moment.',
};

/** What is wrong in a field. A limit of money arrives in the smallest unit. */
const fieldProblems: Record<FieldCode, (limit: string | null) => string> = {
  required: () => 'This is needed.',
  unknown: () => 'We do not know this one.',
  wrong_type: () => 'This does not fit here.',
  format: () => 'This does not look right.',
  too_small: (limit) => (limit ? `At least ${limit}.` : 'This is too little.'),
  too_large: (limit) => (limit ? `At most ${limit}.` : 'This is too much.'),
  too_short: (limit) => (limit ? `At least ${limit} characters.` : 'This is too short.'),
  too_long: (limit) => (limit ? `At most ${limit} characters.` : 'This is too long.'),
  too_many: (limit) => (limit ? `At most ${limit}.` : 'These are too many.'),
  not_allowed: () => 'This is not possible here.',
  in_future: () => 'This day has not come yet.',
  does_not_exist: () => 'This does not exist any more.',
};

const matchReasons: Record<MatchReasonCode, (reason: MatchReason) => string> = {
  same_amount: () => 'same amount',
  tip: (r) => `${r.difference ? f.money(r.difference) : 'a little'} more on the card (tip)`,
  currency_gap: () => 'amount fits after exchange',
  amount_differs: (r) => (r.difference ? `${f.money(r.difference)} apart` : 'another amount'),
  same_day: () => 'same day',
  days_apart: (r) => `${things(r.days ?? 1, 'day', 'days')} apart`,
  same_merchant: () => 'name fits',
  similar_merchant: () => 'name fits a little',
  other_merchant: () => 'another name',
  another_candidate: () => 'another receipt fits nearly as well',
};

const history: Record<HistoryKind, (who: string) => string> = {
  created: (who) => `${who} began this claim`,
  submitted: (who) => `${who} sent it in`,
  withdrawn: (who) => `${who} took it back`,
  manager_approved: (who) => `${who} approved it`,
  finance_approved: (who) => `${who} approved it for finance`,
  changes_requested: (who) => `${who} asked for changes`,
  rejected: (who) => `${who} rejected it`,
  commented: (who) => `${who} wrote`,
  in_payment: (who) => `${who} put it into a payment`,
  payment_cancelled: (who) => `${who} cancelled the payment`,
  paid: (who) => `${who} paid it`,
  closed: () => 'Closed, because all of it was on a company card',
};

const activities: Record<ActivityKind, (who: string, about: string) => string> = {
  expense_created: (who, about) => `${who} added ${about}`,
  claim_submitted: (who, about) => `${who} sent in ${about}`,
  claim_withdrawn: (who, about) => `${who} took ${about} back`,
  claim_approved: (who, about) => `${who} approved ${about}`,
  claim_sent_back: (who, about) => `${who} asked for changes in ${about}`,
  claim_rejected: (who, about) => `${who} rejected ${about}`,
  claim_commented: (who, about) => `${who} wrote about ${about}`,
  payment_created: (who, about) => `${who} made the payment ${about}`,
  payment_paid: (who, about) => `${who} marked ${about} as paid`,
  payment_cancelled: (who, about) => `${who} cancelled the payment ${about}`,
  card_paid: (_, about) => `A company card paid at ${about}`,
  card_matched: (who, about) => `${who} pinned the card payment at ${about} to its receipt`,
  card_unmatched: (who, about) => `${who} took the card payment at ${about} off its receipt`,
  card_private: (who, about) => `${who} marked the card payment at ${about} as private`,
  repayment_settled: (who, about) => `${who} settled the private spending at ${about}`,
  vat_decided: (who, about) => `${who} decided about the VAT of ${about}`,
  budget_changed: (who, about) => `${who} changed the budget of ${about}`,
  rule_changed: (who, about) => `${who} changed the rule ${about}`,
  person_created: (who, about) => `${who} added ${about}`,
  person_changed: (who, about) => `${who} changed ${about}`,
};
/** What stands in quotes is a title that somebody gave; numbers and names stand alone. */
const quoted: ReadonlySet<ActivityKind> = new Set([
  'claim_submitted',
  'claim_withdrawn',
  'claim_approved',
  'claim_sent_back',
  'claim_rejected',
  'claim_commented',
] satisfies ActivityKind[]);

const ruleName: Record<RuleCode, string> = {
  over_limit: 'Limits',
  receipt_missing: 'Receipt needed',
  category_blocked: 'Not paid for',
  closed_day: 'Weekends and holidays',
  too_old: 'Too old',
  duplicate_receipt: 'The same receipt twice',
  paid_by_card: 'Paid with the card already',
  split_purchase: 'One purchase in parts',
  unusual_amount: 'Much more than usual',
};

/** "Law 55(1)(a), Reg. 59" -> "Article 55(1)(a) of the VAT law and Article 59 of the Executive Regulation". */
const article = (reference: string): string =>
  f.list(
    reference.split(', ').map((part) => {
      const [, book, number] = part.match(/^(Law|Reg\.|Min\. Dec\.) (.+)$/) ?? [];
      if (book === 'Law') return `Article ${number} of the VAT law`;
      if (book === 'Reg.') return `Article ${number} of the Executive Regulation`;
      return book ? `Ministerial Decision ${number}` : part;
    }),
  );

/** Codes and numbers of the contract as sentences. */
export const sentences = {
  /** Fits into <Finding>: `<Finding severity={finding.severity} {...t.finding(finding, about)} />`. */
  finding: (finding: Finding, about: FindingAbout = {}): Said & { word: string } => ({
    word: severityWord[finding.severity],
    ...findings[finding.code](finding.details, about, finding),
  }),
  /** The button beside it, or null where the person can do nothing. */
  findingButton: ({ code, severity, details }: Finding): string | null => {
    if (code === 'duplicate_receipt' && !details.other) return null;
    const label = findingButtons[code];
    return severity === 'inform' && label === 'Say why' ? null : label;
  },
  /** What the person still has to say, as one line at the end of a new expense; empty when it is all there. */
  stillOpen: (fields: NonNullable<FindingDetails['fields']>): string =>
    fields.length > 0
      ? `Still open before you send it in: ${f.list(fields.map((field) => missingField[field]))}.`
      : '',
  /** "2 stop it, 1 to check": the findings of a claim or an expense in a few words, for a row of a list. */
  findingCounts: ({ stop, warn }: { stop: number; warn: number }): string =>
    [stop ? `${stop} ${stop === 1 ? 'stops' : 'stop'} it` : '', warn ? `${warn} to check` : '']
      .filter(Boolean)
      .join(', '),
  /** Figures in sentences as they are said: "AED 66.00" -> "66 dirhams". For what is read aloud. */
  aloud: (sentence: string): string =>
    sentence.replace(
      /AED ([\u2212\d,]+)(\.\d\d)?/g,
      (_, whole: string, rest = '') =>
        `${whole}${rest === '.00' ? '' : rest} ${whole === '1' && rest === '.00' ? 'dirham' : 'dirhams'}`,
    ),

  vatReason: (reason: VatReason): string => vatReasons[reason.code](reason),
  /** The law behind a judgement in words, or null for a rule without one. */
  article: (reference: string | null): string | null => (reference ? article(reference) : null),
  /** One sentence for the page of an expense. */
  vatOf: (
    vat: { status: VatStatus; onReceipt: Money; reclaimed: Money; reasons: VatReason[] },
    category?: FindingAbout['category'],
  ): string => {
    const why = vat.reasons[0] ? vatReasons[vat.reasons[0].code](vat.reasons[0]) : '';
    const law = vat.reasons[0]?.article ? ` (${article(vat.reasons[0].article)})` : '';
    return {
      recoverable: `The VAT of ${f.money(vat.reclaimed)} can be reclaimed.`,
      blocked: `VAT on ${speak(category).name} cannot be reclaimed${law}.`,
      evidence_missing: `The VAT of ${f.money(vat.onReceipt)} cannot be reclaimed yet. ${why}`,
      no_vat: why || 'There is no VAT on it.',
      review: `Finance has to decide about the VAT of ${f.money(vat.onReceipt)}.`,
    }[vat.status].trim();
  },

  matchReason: (reason: MatchReason): string => matchReasons[reason.code](reason),

  problem: (problem: {
    code: ProblemCode | 'no_network' | 'no_answer';
    details?: ProblemDetails;
  }): string => problems[problem.code](problem.details ?? {}),
  /** `currency` for fields of money, whose limit is in the smallest unit. */
  fieldProblem: (problem: { code: FieldCode; limit?: number }, currency?: string): string => {
    const { code, limit } = problem;
    if (limit === undefined) return fieldProblems[code](null);
    return fieldProblems[code](currency ? f.money({ amount: limit, currency }) : f.number(limit));
  },

  /** One line in the history of a claim. What somebody wrote stands below it in quotes. */
  happened: (
    entry: { kind: HistoryKind; by: { id: string; name: LocalText } | null },
    myId?: string,
  ): string =>
    history[entry.kind](
      entry.by ? (entry.by.id === myId ? 'You' : f.pick(entry.by.name)) : 'Masroof',
    ),
  /** "Sara Khan approved this at 14:02.": somebody was faster. */
  decidedMeanwhile: (kind: HistoryKind, by: LocalText | null, moment: string): string => {
    const who = by ? f.pick(by) : 'Masroof';
    const what: Partial<Record<HistoryKind, string>> = {
      manager_approved: 'approved this',
      finance_approved: 'approved this',
      changes_requested: 'asked for changes',
      rejected: 'rejected this',
      withdrawn: 'took this back',
      in_payment: 'put this into a payment',
      paid: 'paid this',
    };
    return `${who} ${what[kind] ?? 'changed this'} at ${f.time(moment)}.`;
  },

  /** One line of the activity log. */
  activityLine: (entry: {
    kind: ActivityKind;
    by: { name: LocalText } | null;
    about: string;
    amount: Money | null;
  }): string => {
    const about =
      entry.kind === 'rule_changed'
        ? `“${ruleName[entry.about as RuleCode] ?? entry.about}”`
        : quoted.has(entry.kind)
          ? f.quote(entry.about)
          : f.safe(entry.about);
    const line = activities[entry.kind](entry.by ? f.pick(entry.by.name) : 'Masroof', about);
    return entry.amount ? `${line}, ${f.money(entry.amount)}` : line;
  },

  ruleName,
};
