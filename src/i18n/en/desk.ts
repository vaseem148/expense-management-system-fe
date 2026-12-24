import type { Grade, LimitPer, Outlook, RuleCode, RuleSettings, Severity } from '../codes';
import { formatsOf, type LocalText, type Money } from '../format';
import { counted } from '../plural';

const f = formatsOf('en');
const figure = (sum: Money) => f.money(sum).replace(/^[A-Z]{3} /, '');

/** Pieces of a sentence; what stands in `value` can be changed and is drawn underlined. */
export type Pieces = (string | { value: string })[];

/** What managers, finance and administrators do: approvals, cards, budgets, VAT, payments, rules, people, activity. */
export const desk = {
  approvals: {
    title: 'Approvals',
    /** "7 claims, AED 11,482.00" */
    line: (claims: number, total: Money) =>
      `${claims === 1 ? '1 claim' : `${f.number(claims)} claims`}, ${f.money(total)}`,
    clean: counted({ one: '# claim is clean', other: '# claims are clean' }),
    cleanText: (total: Money) =>
      `${f.money(total)} together. All receipts are there, all within the rules.`,
    approveThese: counted({
      zero: 'Choose what to approve',
      one: 'Approve this one',
      other: 'Approve these #',
    }),
    approvedTogether: counted({ one: '# claim approved', other: '# claims approved' }),
    leftOver: counted({
      one: '# claim changed in the meantime and waits below.',
      other: '# claims changed in the meantime and wait below.',
    }),
    lookAtThese: 'Look at these',
    more: counted({ one: '# more', other: '# more' }),
    /** "3 expenses · waiting since Tuesday" */
    since: (expenses: number, moment: string) =>
      `${expenses === 1 ? '1 expense' : `${f.number(expenses)} expenses`} · waiting since ${f.nearDayInside(f.dayOf(moment))}`,
    approvedBy: (person: LocalText) => `Approved by ${f.pick(person)}`,
    decidedToday: 'Decided today',
    empty: 'Nothing waits for you.',
    emptySince: (moment: string) =>
      `Nothing waits for you. The last one went through at ${f.time(moment)}.`,
    pickOne: 'Choose a claim to decide about it.',
  },

  approval: {
    title: 'Approval',
    /** "Consultant, Strategy" */
    position: (grade: string, department: string) => `${grade}, ${department}`,
    /** "6 expenses, 2 to 9 Dec" */
    summary: (expenses: number, period: string) =>
      [expenses === 1 ? '1 expense' : `${f.number(expenses)} expenses`, period]
        .filter(Boolean)
        .join(', '),
    odd: 'What is odd',
    clean: 'All receipts are there, all within the rules.',
    receipts: 'The receipts',
    receiptOf: (at: number, all: number) => `Receipt ${at} of ${all}`,
    budget: 'Budget',
    /** With this claim counted in. */
    after: (department: string, left: Money, month: string) =>
      left.amount < 0
        ? `After this, ${department} is ${f.money({ ...left, amount: -left.amount })} over its budget for ${f.monthName(month)}.`
        : `After this, ${department} has ${f.money(left)} left in ${f.monthName(month)}.`,
    noBudget: (department: string, month: string) =>
      `${department} has no budget for ${f.monthName(month)}.`,
    thisClaim: 'This claim',

    approve: (sum: Money) => `Approve ${f.money(sum)}`,
    ask: 'Ask for changes',
    reject: 'Reject',
    whatToChange: (person: LocalText) => `What should ${f.firstName(person)} change?`,
    readyQuestions: [
      'Who was at the table?',
      'The receipt cannot be read',
      'Please split private items',
    ],
    sendBack: 'Send back',
    oneSentence: 'One sentence is needed.',
    why: 'Why?',
    whyText: (person: LocalText) =>
      `${f.firstName(person)} reads this. The claim is closed for good.`,
    rejectClaim: 'Reject the claim',

    approved: 'Approved',
    approvedNext: (person: LocalText) => `Approved. Next: ${f.pick(person)}`,
    sentBack: (person: LocalText) => `Sent back to ${f.pick(person)}`,
    rejected: 'Rejected',
    nowFinance: (above: Money) => `Now with finance, because it is above ${f.money(above)}.`,
    own: 'This is your own claim. Somebody else decides about it.',
    shared:
      'This belongs to the shared company, so you can look but not decide. Your own people have a flamingo dot.',
  },

  cards: {
    title: 'Cards',
    own: 'Company card',
    segments: { open: 'To do', matched: 'Matched', private: 'Private' },
    /** "AED 3,420.00 of 10,000.00 this month" */
    spent: (spent: Money, limit: Money) => `${f.money(spent)} of ${figure(limit)} this month`,
    allCards: 'All cards',
    foundThemselves: counted({
      one: '# payment found its receipt by itself',
      other: '# payments found their receipts by themselves',
    }),
    suggestions: 'Suggestions',
    fits: (score: number) => `fits ${f.percent(score)}`,
    pin: 'Pin together',
    notThis: 'Not this one',
    pinned: 'Pinned',
    refused: 'Not suggested again',
    takeApart: 'Take apart',
    takenApart: 'Taken apart',
    byItself: 'pinned by itself',
    byPerson: 'pinned by hand',
    noReceipt: 'No receipt yet',
    addReceipt: 'Add receipt',
    otherReceipt: 'Choose another receipt',
    candidates: 'Receipts that could fit',
    noCandidates: 'No receipt fits. Add one, or say that it was private.',
    /** Below "USD 42.00": what the bank took. */
    foreign: (billed: Money, fee: Money) =>
      fee.amount > 0 ? `${f.money(billed)} with a fee of ${f.money(fee)}` : f.money(billed),
    wasPrivate: 'It was private',
    privateText: (sum: Money, shop: string) =>
      `Mark ${f.money(sum)} at ${f.safe(shop)} as private? It will be kept back from your next payment.`,
    note: 'Note',
    markedPrivate: 'Marked as private',
    notPrivate: 'It was not private',
    keptBack: 'Kept back from a payment',
    toKeepBack: 'Still to be kept back',
    repayments: 'Private spending',
    owed: (sum: Money) => `${f.money(sum)} still to be paid back`,
    transferred: 'It was paid back',
    waive: 'Let it go',
    waiveWhy: 'Why does the company let it go?',
    settled: 'Settled',
    payments: 'Card payments',
    receipts: 'Receipts without a payment',
    everybody: 'Everybody',
    allMonths: 'All months',
    search: 'Shop or note',
    empty: 'Every card payment has its receipt.',
    noneMatched: 'Nothing is pinned yet.',
    nonePrivate: 'Nobody has spent anything private.',
    noCard: 'You have no company card.',
  },

  budgets: {
    title: 'Budgets',
    together: 'All together',
    /** "AED 214,300.00 of 260,000.00" */
    of: (used: Money, budget: Money) => `${f.money(used)} of ${figure(budget)}`,
    expected: (likely: Money, low: Money, high: Money) => {
      const bare = (sum: Money) => f.roughly(sum).replace(/^AED /, '');
      return `We expect ${f.roughly(likely)} at the end of the month, between ${bare(low)} and ${bare(high)}.`;
    },
    tested: (inside: number, tested: number) =>
      tested === 0
        ? 'There is not enough of the past yet to check this range.'
        : `In the last ${tested} months the range was right ${inside === 1 ? 'once' : `${inside} times`}.`,
    left: (sum: Money) =>
      sum.amount < 0
        ? `${f.roughly({ ...sum, amount: -sum.amount })} over`
        : `${f.roughly(sum)} left`,
    /** Only when something is wrong. */
    outlook: (outlook: Outlook, budget: Money | null, left: Money | null, likely: Money | null) => {
      if (outlook === 'tight') return 'Could pass the limit before the month ends.';
      if (outlook !== 'over') return null;
      if (left && left.amount < 0) return 'The limit is passed.';
      return budget && likely && likely.amount > budget.amount
        ? `Will probably end ${f.roughly({ ...likely, amount: likely.amount - budget.amount })} over the limit.`
        : 'Will probably pass the limit.';
    },
    spent: 'Spent',
    submitted: 'Submitted',
    free: 'Left',
    expectedShort: 'Expected',
    limit: 'Budget',
    /** "Strategy: 47,600 of 60,000 dirhams spent, 3,200 submitted, 9,200 left" */
    meterAloud: (name: string, spent: Money, budget: Money, submitted: Money, left: Money) => {
      const bare = (sum: Money) => f.roughly(sum).replace(/^AED /, '');
      const rest =
        left.amount < 0 ? `${bare({ ...left, amount: -left.amount })} over` : `${bare(left)} left`;
      return `${name}: ${bare(spent)} of ${bare(budget)} dirhams spent, ${bare(submitted)} submitted, ${rest}`;
    },
    dayByDay: 'Day by day',
    byCategory: 'By category',
    twelveMonths: 'The last twelve months',
    largest: 'The largest expenses',
    day: 'Day',
    month: 'Month',
    category: 'Category',
    withoutCategory: 'Without a category',
    change: 'Change the budget',
    set: 'Set a budget',
    amountFor: (month: string) => `Budget for ${f.month(month)}`,
    andAfter: 'Also for the months after',
    saved: 'Budget saved',
    none: (month: string) =>
      `No budget is set for ${f.monthName(month)}. Spending is counted all the same.`,
    /** For the title of a chart. */
    willEnd: (department: string, over: Money) =>
      over.amount > 0
        ? `${department} will end ${f.roughly(over)} over`
        : `${department} stays within its budget`,
  },

  vat: {
    title: 'VAT to reclaim',
    running: 'This quarter is still running.',
    reclaimed: 'Can be reclaimed',
    blocked: 'Cannot (law)',
    missing: 'Proof is missing',
    toDecide: 'To decide',
    can: 'Can be reclaimed',
    cannot: 'Cannot',
    why: 'Why?',
    oneSentence: 'One sentence is needed.',
    decided: 'Decided',
    takeBack: 'Take the decision back',
    decidedBy: (person: LocalText, moment: string) =>
      `${f.pick(person)} decided this, ${f.when(moment)}.`,
    search: 'Shop, TRN or invoice no.',
    all: 'All',
    table: {
      date: 'Date',
      shop: 'Shop',
      trn: 'TRN',
      invoice: 'Invoice no.',
      net: 'Net',
      vat: 'VAT',
      status: 'Status',
      proof: 'Proof',
    },
    /** "TRN 100482917300003" on a line of the phone. */
    trn: (trn: string) => (trn ? `TRN ${trn}` : 'no TRN'),
    whyTitle: 'Why',
    missingTitle: 'What is missing',
    whatToDo: 'What to do',
    askFor: (person: LocalText) => `Ask ${f.firstName(person)} for a tax invoice`,
    /** The comment that this button writes into the claim. */
    askText: (shop: string) =>
      `Could you get a tax invoice from ${f.safe(shop)}? Without it the VAT cannot be reclaimed.`,
    askedFor: 'Written into the claim',
    byCategory: 'By category',
    lost: 'Not reclaimed',
    foot: 'Worked out from the law as we read it. Nobody has checked it as a tax adviser.',
    judgement: 'not checked',
    empty: 'No expenses in this quarter yet.',
    download: 'Download CSV',
    shared: 'This line belongs to the shared company, so you cannot decide about it.',
  },

  payments: {
    title: 'Payments',
    ready: 'Ready to pay',
    /** "12 claims of 9 people" */
    readyLine: (claims: number, people: number) =>
      `${claims === 1 ? '1 claim' : `${f.number(claims)} claims`} of ${people === 1 ? '1 person' : `${f.number(people)} people`}`,
    make: 'Make a payment',
    which: 'Which claims?',
    create: 'Create',
    created: 'Payment created',
    soFar: 'Payments so far',
    empty: 'Nothing to pay. Approved claims will wait here.',
    noneYet: 'Nobody has been paid yet.',
    noIban: (person: LocalText) =>
      `${f.firstName(person)} has no bank account on file and is not in this payment.`,
    ownClaim: 'Your own claims are paid by somebody else.',
    shared: 'From the shared company: you can look, but not pay them.',
    leftOut: counted({
      one: '# claim is no longer approved and was left out.',
      other: '# claims are no longer approved and were left out.',
    }),
  },

  payment: {
    title: 'Payment',
    /** "Fatima Al Suwaidi made it, 24 Dec, 11:30" */
    madeBy: (person: LocalText, moment: string) => `${f.pick(person)} made it, ${f.when(moment)}`,
    iban: (last4: string) => `IBAN … ${last4}`,
    keptBack: 'kept back for private spending',
    total: 'Total',
    bankFile: 'Download the bank file',
    markPaid: 'Mark as paid',
    markPaidText: (people: number, day: string) =>
      `${people === 1 ? '1 person' : `${f.number(people)} people`} will see “Paid ${f.day(day)}”. This cannot be undone.`,
    paidOn: 'Day of the payment',
    cancel: 'Cancel this payment',
    cancelText: 'Its claims go back to those that are ready to pay.',
    cancelWhy: 'Why?',
    keep: 'Keep it',
    cancelled: 'Payment cancelled',
    paid: 'Marked as paid',
    table: { person: 'Person', account: 'Account', claims: 'Claims', amount: 'Amount' },
  },

  rules: {
    title: 'Rules',
    readOnly: 'This is what Masroof checks before you submit.',
    shared: 'You change the rules for your own people. The rest of the company keeps its own.',
    limits: 'Limits',
    /** "Client meals, per person" */
    limitFor: (category: string, per: LimitPer) =>
      `${category}, ${{ expense: 'per expense', person: 'per person', night: 'per night', day: 'per day' }[per]}`,
    everybodyElse: 'Everybody else',
    noLimit: 'no limit',
    others: 'The other rules',
    does: { stop: 'Stops', warn: 'Warns', inform: 'Informs' } satisfies Record<Severity, string>,
    whatItDoes: 'What the rule does',
    active: 'The rule is on',
    off: 'Switched off',
    /** Each rule as a sentence with its values; `names` are the names of its categories. */
    sentence: (code: RuleCode, settings: RuleSettings, names: string[] = []): Pieces => {
      const days = (count = 0) => (count === 1 ? '1 day' : `${count} days`);
      switch (code) {
        case 'over_limit':
          return ['Every category has a limit for each grade.'];
        case 'receipt_missing':
          return [
            'Above ',
            { value: settings.above ? f.money(settings.above) : '…' },
            ' a receipt is needed.',
          ];
        case 'category_blocked':
          return ['The company does not pay for: ', { value: f.list(names) || 'nothing yet' }, '.'];
        case 'closed_day': {
          const closed = [
            settings.weekend ? 'weekends' : '',
            settings.holidays ? 'public holidays' : '',
          ].filter(Boolean);
          return [
            'Spending on ',
            { value: f.list(closed) || 'no day' },
            ' is pointed out',
            ...(names.length ? [', except for: ', { value: f.list(names) }] : []),
            '.',
          ];
        }
        case 'too_old':
          return ['A receipt may be ', { value: days(settings.days) }, ' old.'];
        case 'duplicate_receipt':
          return ['No receipt twice within ', { value: days(settings.days) }, '.'];
        case 'paid_by_card':
          return [
            'What a company card paid up to ',
            { value: days(settings.days) },
            ' before or after is not paid back again.',
          ];
        case 'split_purchase':
          return [
            'Receipts of one shop within ',
            { value: days(settings.days) },
            ' count together against the limit.',
          ];
        case 'unusual_amount':
          return [
            'An amount far above the usual one is pointed out, once there are ',
            { value: `${settings.minCount ?? 0} earlier purchases` },
            ' to compare it with.',
          ];
      }
    },
    fields: {
      above: 'From which amount?',
      days: 'How many days?',
      categories: 'Which categories?',
      weekend: 'Weekends',
      holidays: 'Public holidays',
      strictness: 'How far above the usual?',
      strictnessHint: '2 speaks early, 10 only for extremes.',
      minCount: 'How many earlier purchases?',
      limit: 'Limit',
      per: 'Counted',
    },
    addGrade: 'Another limit for a grade',
    removeGrade: 'No limit of its own',
    appliesNow: 'Applies from now on, also to claims that still wait for a decision.',
    saved: 'Saved',
    changedBy: (person: LocalText | null, moment: string, mine: boolean) =>
      `Changed by ${mine ? 'you' : person ? f.pick(person) : 'Masroof'}, ${f.when(moment)}`,
    neverChanged: 'Never changed',
    example: 'What people read',
    daysOff: 'Days off',
    weekend: 'Every Saturday and Sunday',
    holidaysOf: (year: string) => `Public holidays ${year}`,
    tooSmall: 'A limit must be at least AED 1.00.',
  },

  people: {
    title: 'People',
    search: 'Name, email or position',
    allDepartments: 'All departments',
    allRoles: 'All roles',
    switchedOff: 'Switched off',
    reportsTo: (person: LocalText) => `reports to ${f.pick(person)}`,
    reportsToNobody: 'reports to nobody',
    position: (grade: Grade, department: string) =>
      `${{ associate: 'Associate', consultant: 'Consultant', principal: 'Principal', partner: 'Partner' }[grade]}, ${department}`,
    fields: {
      nameEnglish: 'Name in English',
      nameArabic: 'Name in Arabic',
      email: 'Email',
      jobEnglish: 'Position in English',
      jobArabic: 'Position in Arabic',
      role: 'Role',
      grade: 'Grade',
      department: 'Department',
      manager: 'Manager',
      nobody: 'Nobody',
      iban: 'IBAN',
      ibanHint: (last4: string | null) =>
        last4 ? `The one ending with ${last4} stays if this is empty.` : 'AE and 21 digits.',
      active: 'May sign in',
    },
    table: {
      name: 'Name',
      department: 'Department',
      grade: 'Grade',
      role: 'Role',
      manager: 'Manager',
    },
    new: 'New person',
    create: 'Create',
    created: (person: LocalText) => `${f.pick(person)} can sign in now.`,
    firstPassword: 'First password',
    firstPasswordText: 'You see it only once. Hand it over in person.',
    copy: 'Copy',
    copied: 'Copied',
    whoTakesOver: (people: number, person: LocalText) =>
      `${people === 1 ? '1 person reports' : `${f.number(people)} people report`} to ${f.firstName(person)}. Who takes over?`,
    ownManager: 'Nobody can be their own manager.',
    shared: 'People of the shared company can be looked at, not changed.',
    empty: 'Nobody fits this search.',
  },

  activity: {
    title: 'Activity',
    filter: {
      all: 'All',
      claims: 'Claims',
      cards: 'Cards',
      money: 'Money',
      settings: 'Rules and people',
    },
    everybody: 'Everybody',
    empty: 'Nothing has happened yet.',
  },

  /** The list of shortcuts behind "?". */
  keys: {
    title: 'Keyboard',
    everywhere: 'Everywhere',
    newReceipt: 'Add a receipt',
    search: 'Search',
    goTo: (page: string) => `Go to ${page}`,
    help: 'Show this list',
    close: 'Close what is open',
    approvals: 'Approvals',
    next: 'Next',
    previous: 'Previous',
    approve: 'Approve',
    ask: 'Ask for changes',
    reject: 'Reject',
    enlarge: 'Picture large',
    cards: 'Cards',
    move: 'Move',
    pin: 'Pin together',
    refuse: 'Not this one',
    space: 'Space',
  },
};
