import type {
  ClaimState,
  Grade,
  InvoiceKind,
  LimitPer,
  PaidWith,
  PaymentState,
  RepaymentState,
  Role,
  Severity,
  TransactionState,
  VatStatus,
} from '../codes';
import { formatsOf, type LocalText } from '../format';
import { counted } from '../plural';

const f = formatsOf('en');

const role = {
  employee: 'Employee',
  manager: 'Manager',
  finance: 'Finance',
  admin: 'Administrator',
} satisfies Record<Role, string>;

/** Words that many pages use. */
export const shared = {
  app: {
    name: 'Masroof',
    /** The title of the browser tab. */
    title: (page: string) => `${page} · Masroof`,
    welcomeTitle: 'Masroof: expenses, cards and VAT',
  },

  nav: {
    label: 'Main pages',
    skip: 'Skip to the content',
    home: 'Home',
    capture: 'Add receipt',
    expenses: 'Expenses',
    claims: 'Claims',
    approvals: 'Approvals',
    cards: 'Cards',
    budgets: 'Budgets',
    vat: 'VAT',
    payments: 'Payments',
    rules: 'Rules',
    people: 'People',
    activity: 'Activity',
    more: 'More',
    settings: 'Settings',
    about: 'About this demo',
    signIn: 'Sign in',
    signOut: 'Sign out',
    /** Always written in the other language. */
    otherLanguage: 'العربية',
    dark: 'Dark',
    light: 'Light',
    account: 'Your account',
    waiting: counted({ one: '# waits for you', other: '# wait for you' }),
  },

  act: {
    tryAgain: 'Try again',
    undo: 'Undo',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    back: 'Back',
    backToHome: 'Back to Home',
    /** For the arrow in the head of a page: "Back to Claims". */
    backTo: (page: string) => `Back to ${page}`,
    showMore: 'Show more',
    showAll: 'Show all',
    showOlder: 'Show older',
    showLess: 'Show less',
    clear: 'Clear',
    delete: 'Delete',
    keepIt: 'Keep it',
    select: 'Select',
    done: 'Done',
    open: 'Open',
    send: 'Send',
    search: 'Search',
    filter: 'Filter',
    next: 'Next',
    previous: 'Previous',
    download: 'Download CSV',
    showAsTable: 'Show as table',
    showAsChart: 'Show as chart',
    menu: 'More actions',
    change: (what: string) => `Change ${what}`,
  },

  count: {
    expenses: counted({ one: '# expense', other: '# expenses' }),
    claims: counted({ one: '# claim', other: '# claims' }),
    receipts: counted({ one: '# receipt', other: '# receipts' }),
    cardPayments: counted({ one: '# card payment', other: '# card payments' }),
    payments: counted({ one: '# payment', other: '# payments' }),
    people: counted({ one: '# person', other: '# people' }),
    days: counted({ one: '# day', other: '# days' }),
    nights: counted({ one: '# night', other: '# nights' }),
    items: counted({ one: '# item', other: '# items' }),
    lines: counted({ one: '# line', other: '# lines' }),
    minutes: counted({ one: '# minute', other: '# minutes' }),
    seconds: counted({ one: '# second', other: '# seconds' }),
    results: counted({ zero: 'Nothing found', one: '# result', other: '# results' }),
  },

  dates: {
    label: 'Day',
    today: 'Today',
    yesterday: 'Yesterday',
    placeholder: '24 Dec',
    pick: 'Choose from the month',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    notADay: 'This is not a day. Write it like 24.12.2026.',
  },

  field: {
    unsure: 'We are not sure, please check',
    unsureAloud: 'not certain',
    optional: 'optional',
    currency: 'Currency',
    notAnAmount: 'This is not an amount. Write it like 1,240.50.',
    chooseOne: 'Choose one',
    noChoice: 'Nothing fits this search',
    notFound: 'not found',
  },

  role,
  grade: {
    associate: 'Associate',
    consultant: 'Consultant',
    principal: 'Principal',
    partner: 'Partner',
  } satisfies Record<Grade, string>,

  /** What a screen reader says before the title of a finding. */
  severity: {
    stop: 'Stops',
    warn: 'To check',
    inform: 'Good to know',
  } satisfies Record<Severity, string>,

  /** Where a claim is, or who has it. In the lists of the contract the person is not always named. */
  claimState: (
    state: ClaimState,
    about: { person?: LocalText | null; paidOn?: string | null } = {},
  ): string => {
    const words: Record<ClaimState, string> = {
      draft: 'Draft',
      submitted: about.person ? `With ${f.firstName(about.person)}` : 'With the manager',
      finance_review: 'With finance',
      changes_requested: 'Changes asked',
      approved: 'Approved',
      in_payment: 'On its way',
      paid: about.paidOn ? `Paid ${f.day(about.paidOn)}` : 'Paid',
      closed: 'Closed',
      rejected: 'Rejected',
    };
    return words[state];
  },

  paymentState: (state: PaymentState, paidOn?: string | null): string =>
    ({
      ready: 'Open',
      paid: paidOn ? `Paid ${f.day(paidOn)}` : 'Paid',
      cancelled: 'Cancelled',
    })[state],

  cardState: {
    open: 'No receipt yet',
    matched: 'Pinned',
    private: 'Private',
  } satisfies Record<TransactionState, string>,

  repaymentState: {
    open: 'Still to be kept back',
    deducted: 'Kept back',
    transferred: 'Paid back',
    waived: 'Let go',
  } satisfies Record<RepaymentState, string>,

  vatStatus: {
    recoverable: 'Can be reclaimed',
    blocked: 'Cannot be reclaimed',
    evidence_missing: 'Proof is missing',
    no_vat: 'No VAT on it',
    review: 'To decide',
  } satisfies Record<VatStatus, string>,

  invoiceKind: {
    none: 'No tax invoice',
    simplified: 'Simplified tax invoice',
    full: 'Full tax invoice',
  } satisfies Record<InvoiceKind, string>,

  paidWith: {
    own_money: 'Cash or own card',
    company_card: 'Company card',
  } satisfies Record<PaidWith, string>,
  companyCard: (last4: string) => `Company card ${last4}`,

  per: {
    expense: 'per expense',
    person: 'per person',
    night: 'per night',
    day: 'per day',
  } satisfies Record<LimitPer, string>,

  stamp: { approved: 'APPROVED', paid: 'PAID', rejected: 'REJECTED' },

  /** The states that every page can have. */
  page: {
    broken: 'This did not load.',
    brokenHint: 'The rest of the page still works.',
    request: (id: string) => `Request ${id}`,
    offline: 'No network.',
    offlineSince: (moment: string | number) => `No network. This is from ${f.time(moment)}.`,
    needsNetwork: 'Needs a network',
    backOnline: 'Back online',
    waking: 'The free server is waking up. This takes up to a minute, only the first time.',
    loading: 'Loading',
    /** "This page is for finance and administrators." */
    notAllowed: (roles: Role[]) => {
      const words: Record<Role, string> = {
        employee: 'employees',
        manager: 'managers',
        finance: 'finance',
        admin: 'administrators',
      };
      return `This page is for ${f.list(roles.map((one) => words[one]))}.`;
    },
    notFound: 'This does not exist any more, or it was never yours to see.',
    notFoundTitle: 'Nothing here',
    shared: 'You are looking at the shared company. Your own people have a flamingo dot.',
    /** The dot at the avatar of the visitor's own people. */
    ownPerson: 'One of your own people',
    sumOf: (expenses: number) =>
      expenses === 1 ? 'Sum of 1 expense' : `Sum of ${f.number(expenses)} expenses`,
    nothingMatches: (search: string) => `Nothing matches ${f.quote(search)}.`,
    yourVersion: 'Your version',
    useNew: 'Use the new one',
    saved: 'Saved',
    totalAloud: 'Total',
  },
};
