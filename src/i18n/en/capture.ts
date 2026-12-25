import type { CategoryWhy, ReadingEngine, ReadingFallback, Role, Scope } from '../codes';
import { formatsOf, type LocalText, type Money } from '../format';
import { counted } from '../plural';

const f = formatsOf('en');

/** The way of a receipt: welcome, home, capture, expenses, claims. */
export const capture = {
  welcome: {
    headline: 'Snap it. Forget it.\nGet paid back.',
    text: 'Masroof reads your receipts, knows the rules and says so before you submit. Try it as anyone in the company.',
    doors: 'Choose who you want to be',
    door: {
      employee: { title: 'Employee', text: 'Photograph a receipt and claim it.' },
      manager: { title: 'Manager', text: 'Approve your team in a minute.' },
      finance: { title: 'Finance', text: 'Match cards, reclaim VAT, pay people.' },
      admin: { title: 'Administrator', text: 'Write the rules everyone gets.' },
    } satisfies Record<Role, { title: string; text: string }>,
    opening: 'Opening your company',
    note: 'You get a person of your own. What you do here is gone after two days.',
    withEmail: 'Sign in with an email',
    failed: 'We could not open the demo. Try again.',
    /** The receipt that prints itself beside the doors. */
    receipt: {
      shop: 'KARAK HOUSE',
      place: 'Al Karama, Dubai',
      items: ['2 Karak chai', '3 Samosa', '1 Water'],
      category: 'Meals',
      purpose: 'Early start at the client',
    },
  },

  home: {
    /** Until 12 it is morning, until 17 afternoon. */
    greeting: (hour: number, name: LocalText) =>
      `Good ${hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, ${f.firstName(name)}`,
    month: (month: string, scope: Scope = 'mine') =>
      ({
        mine: `Your ${f.monthName(month)}`,
        team: `Your department in ${f.monthName(month)}`,
        company: `The company in ${f.monthName(month)}`,
      })[scope],
    /** Against the month before, up to the same day. `month` is the running one. */
    compared: (total: Money, previous: Money, previousMonth: string) => {
      const by = `by this day in ${f.monthName(previousMonth)}`;
      const difference = total.amount - previous.amount;
      if (previous.amount === 0) return `Nothing had been spent ${by}.`;
      if (Math.abs(difference) < 100) return `As much as ${by}.`;
      const sum = f.roughly({ ...total, amount: Math.abs(difference) });
      return `${sum} ${difference < 0 ? 'less' : 'more'} than ${by}.`;
    },
    waiting: 'Waiting for approval',
    payable: 'On its way to you',
    drafts: 'In your drafts',
    submitDraft: (title: string) => `Submit ${f.quote(title)}`,
    needsYou: 'Needs you',
    nothing: 'Nothing waits for you.',
    /** One line for each number of the contract that is not zero. */
    sentBack: counted({
      one: '# claim came back with a question',
      other: '# claims came back with a question',
    }),
    approvals: counted({ one: '# claim waits for you', other: '# claims wait for you' }),
    oldest: (moment: string) => `The oldest since ${f.when(moment)}`,
    cardsWithoutReceipt: counted({
      one: '# payment with your card has no receipt',
      other: '# payments with your card have no receipt',
    }),
    loose: counted({
      one: '# expense is in no claim yet',
      other: '# expenses are in no claim yet',
    }),
    draftClaims: counted({ one: '# claim is still a draft', other: '# claims are still drafts' }),
    toPay: counted({ one: '# approved claim can be paid', other: '# approved claims can be paid' }),
    openCards: counted({
      one: '# card payment has no receipt',
      other: '# card payments have no receipt',
    }),
    vatReview: counted({
      one: '# VAT line waits for a decision',
      other: '# VAT lines wait for a decision',
    }),
    vatMissing: counted({
      one: '# VAT line lacks its proof',
      other: '# VAT lines lack their proof',
    }),
    /** "Omar asks: who was at the table?" */
    asks: (name: LocalText, question: string) => `${f.firstName(name)} asks: ${f.safe(question)}`,
    cardLine: (last4: string, day: string) =>
      `Card ${last4}, ${f.nearDayInside(day)}. No receipt yet`,
    latest: 'Latest expenses',
    allExpenses: 'All expenses',
    lately: 'Lately',
    allActivity: 'All activity',
    department: 'Your department',
    company: 'All departments',
    finance: 'This month',
    financeCards: 'Card payments without a receipt',
    financeVat: 'VAT you can reclaim this quarter',
    financePay: 'Approved, not yet paid',
    rulesThatSpoke: 'Rules that spoke most',
    first: 'Photograph your first receipt, or take one of ours.',
    trySample: 'Try a sample receipt',
    categories: 'What it was for',
  },

  capture: {
    title: 'Add a receipt',
    aim: 'Lay the receipt flat and fill the frame',
    gallery: 'Choose from your photos',
    shutter: 'Take the photo',
    pdf: 'Choose a PDF',
    takePhoto: 'Take a photo',
    chooseFile: 'Choose a file',
    drop: 'Drop a receipt here',
    dropNow: 'Let go to add it',
    formats: (limit: number) => `JPEG, PNG, WebP, HEIC or PDF, up to ${f.megabytes(limit)}`,
    samples: 'Samples',
    samplesText: 'No receipt at hand? Take one of these.',
    flashOn: 'Light on',
    flashOff: 'Light off',
    cameraRefused:
      'Masroof may not use the camera. Allow it in the settings of your phone, or choose a file.',
    allowCamera: 'Allow the camera',
    openSettings: 'Open the settings',

    sending: 'Sending the picture',
    waiting: 'Next in line',
    reading: 'Reading',
    readingAloud: 'Reading the receipt',
    slow: 'Still reading. You can go on; it will be under Expenses.',
    next: 'Next receipt',
    several: (at: number, all: number) => `Receipt ${at} of ${all}`,

    shop: 'Shop',
    trn: 'TRN',
    date: 'Date',
    total: 'Total',
    vat: 'VAT 5%',
    vatIncluded: 'included',
    noVat: 'none shown',
    paidWith: 'Paid with',
    inCash: 'Paid in cash',
    /** The answer to "This was paid with a company card". */
    wasCompanyCard: 'Yes, it was the company card',
    invoiceNumber: 'Invoice no.',
    invoiceKind: 'Kind of receipt',
    items: counted({ one: '# item', other: '# items' }),
    category: 'Category',
    noCategory: 'Not chosen yet',
    /** Why this category was suggested. */
    why: (why: CategoryWhy, shop: string) =>
      ({
        my_history: `because you chose it for ${f.safe(shop)} before`,
        company_history: `because others chose it for ${f.safe(shop)}`,
        merchant_words: 'because of the name of the shop',
        receipt_words: 'because of the words on the receipt',
      })[why],
    claim: 'Claim',
    noClaim: 'Not in a claim yet',
    newClaim: 'New claim',
    purpose: 'What was it for?',
    attendees: 'Who was there?',
    attendeesHint: 'Names and companies of the guests',
    people: 'People at the table',
    peopleHint: 'You and your guests',
    nights: 'Nights',
    sayWhy: 'Say why in one sentence',
    rate: (foreign: Money, rate: number, day: string) =>
      `${foreign.currency} 1 = AED ${(rate / 1_000_000).toFixed(4)} on ${f.day(day)}`,
    toCheck: counted({ zero: 'Nothing to check', one: '# to check', other: '# to check' }),
    looksRight: 'This is right',
    fromReceipt: 'On the receipt',

    add: 'Add to claim',
    save: 'Save',
    saveForLater: 'Save for later',
    stopped: counted({
      one: 'One thing stops this. You can save it and fix it later.',
      other: '# things stop this. You can save it and fix them later.',
    }),
    saved: 'Saved under Expenses',
    added: (claim: string) => `Added to ${f.quote(claim)}`,

    readBy: (engine: ReadingEngine, sample: boolean) => {
      const reader = engine === 'claude' ? 'Read by Claude' : 'Read by our own reader';
      return sample ? `Sample. ${reader}` : reader;
    },
    /** Claude is switched on but did not answer. */
    fallback: 'Read by our own reader. Please look twice.',
    fallbackWhy: {
      slow: 'Claude took too long.',
      refused: 'Claude did not want to read this one.',
      down: 'Claude does not answer at the moment.',
      daily_limit: 'Claude has read enough for today.',
    } satisfies Record<ReadingFallback, string>,
    unreadable:
      'We could not read this one. Type the four lines yourself; the picture stays with it.',
    readAgain: 'Read it again',

    /** Said aloud once the strip has printed: "Karak House, 186 dirhams, 21 December. 2 things to check.", and what is still open. */
    printedAloud: (shop: string, total: string, day: string, toCheck: number, lacks: string) =>
      [
        `${[shop, total, day].filter(Boolean).join(', ')}.`,
        toCheck > 0 ? `${toCheck} ${toCheck === 1 ? 'thing' : 'things'} to check.` : '',
        lacks || (toCheck > 0 ? '' : 'Nothing to check.'),
      ]
        .filter(Boolean)
        .join(' '),

    offline: (moment: number | string) =>
      `Saved on this device at ${f.time(moment)}. It goes up by itself.`,
    offlineHint: 'No network. Fill in what you know, we read the receipt later.',

    video: 'This is a video. We need a picture or a PDF.',
    wrongFile: 'We cannot open this kind of file. We need a picture or a PDF.',
    tooBig: (size: number, limit: number) =>
      `This file has ${f.megabytes(size)}, the limit is ${f.megabytes(limit)}.`,
    emptyFile: 'This file is empty.',
    locked: 'This PDF is locked with a password.',
  },

  /** The picture of a receipt, wherever it is shown. */
  picture: {
    enlarge: 'Show the picture large',
    of: (shop: string) => (shop ? `Receipt from ${f.safe(shop)}` : 'Picture of the receipt'),
    zoomIn: 'Larger',
    zoomOut: 'Smaller',
    turn: 'Turn the picture',
    replace: 'Replace the picture',
    none: 'No picture',
    page: (at: number, all: number) => `Page ${at} of ${all}`,
    download: 'Download the original',
  },

  expenses: {
    title: 'Expenses',
    search: 'Shop, amount or note',
    filter: {
      all: 'All',
      loose: 'Not in a claim',
      check: 'To check',
      card: 'With a card',
      noReceipt: 'No receipt',
    },
    waiting: 'Waiting to go up',
    waitingNetwork: 'Waiting for a network',
    goingUp: 'Going up',
    tryNow: 'Try now',
    refused: 'The server did not take it',
    lacks: 'The day or the amount is missing',
    /** "Receipt from today, 14:05" */
    receiptOf: (moment: string) =>
      `Receipt from ${f.when(moment).replace(/^(Today|Yesterday)/, (day) => day.toLowerCase())}`,
    throwAway: 'Throw it away',
    throwAwayText: 'Throw this receipt away? It is only on this device.',
    inClaim: (title: string) => `in ${f.quote(title)}`,
    notInClaim: 'Not in a claim',
    noShop: 'Shop is missing',
    pickAll: 'Choose all',
    pickThis: 'Choose this expense',
    selected: counted({ one: '# chosen', other: '# chosen' }),
    putIntoClaim: (count: number) => `Put ${f.number(count)} into a claim`,
    whichClaim: 'Into which claim?',
    moved: (count: number, claim: string) => `${f.number(count)} moved to ${f.quote(claim)}`,
    table: {
      date: 'Date',
      shop: 'Shop',
      category: 'Category',
      claim: 'Claim',
      paidWith: 'Paid with',
      vat: 'VAT',
      amount: 'Amount',
    },
    empty: 'No expenses yet. The first receipt takes ten seconds.',
    add: 'Add a receipt',
    pickOne: 'Choose an expense to see its receipt.',
  },

  expense: {
    title: 'Expense',
    history: 'History',
    pinnedTo: (last4: string) => `Pinned to card ${last4}`,
    move: 'Move to another claim',
    putInto: 'Put into a claim',
    takeOut: 'Take it out of the claim',
    delete: 'Delete the expense',
    deleteText: 'Delete this expense and its picture? This cannot be undone.',
    deleted: 'Expense deleted',
    /** A line of a claim that is on its way cannot be changed. */
    sentTo: (person: LocalText | null) =>
      `Sent to ${person ? f.firstName(person) : 'your manager'}. Withdraw the claim to change it.`,
    locked: 'This expense can no longer be changed.',
    gone: 'This expense does not exist any more.',
    changedElsewhere: 'This was changed in the meantime. You see the new values.',
    unsaved: 'Not saved yet',
  },

  claims: {
    title: 'Claims',
    inYourHands: 'In your hands',
    onTheWay: 'On the way',
    done: 'Done',
    new: 'New claim',
    whatFor: 'What is it for?',
    whatForHint: (month: string) => `For example ${f.quote(f.month(month))}`,
    whatForNeeded: 'Give it a name.',
    create: 'Create',
    created: 'Claim created',
    /** "6 expenses · 2 to 9 Dec" */
    line: (expenses: number, period: string) =>
      [expenses === 1 ? '1 expense' : `${f.number(expenses)} expenses`, period]
        .filter(Boolean)
        .join(' · '),
    empty:
      'A claim is a bundle of expenses that you send in together. Yours start themselves when you add a receipt.',
    pickOne: 'Choose a claim to see what is in it.',
  },

  claim: {
    title: 'Claim',
    rename: 'Change the name',
    you: 'You',
    finance: 'Finance',
    paid: 'Paid',
    way: 'The way of this claim',
    wayDone: 'done',
    wayNow: 'now',
    wayOpen: 'still to come',
    inTheWay: 'What stands in the way',
    toPayBack: 'To pay back',
    byCard: 'Paid with a company card',
    keptBack: 'Kept back for private spending',
    total: 'Total',
    talk: 'Talk',
    writeTo: (person: LocalText | null) =>
      person ? `Write to ${f.firstName(person)}` : 'Write a comment',
    submit: (sum: Money) => `Submit ${f.money(sum)}`,
    submitAgain: 'Submit again',
    withdraw: 'Withdraw',
    addReceipt: 'Add receipt',
    addExpenses: 'Add expenses',
    copy: 'Copy into a new claim',
    delete: 'Delete the claim',
    deleteText: 'Delete this claim? Its expenses stay under Expenses.',
    deleted: 'Claim deleted',
    yourAnswer: 'Your answer',
    asked: (person: LocalText | null) =>
      person ? `${f.firstName(person)} asks` : 'A question came back',
    refusedBy: (person: LocalText | null) =>
      person ? `${f.firstName(person)} said no` : 'This claim was rejected',
    stopped: counted({
      one: '# thing stops this claim. It is listed above.',
      other: '# things stop this claim. They are listed above.',
    }),
    sayWhyFirst: (shop: string) => `Say why for ${f.quote(shop)} first.`,
    fillInFirst: (shop: string) => `Fill in what is missing for ${f.quote(shop)} first.`,
    sentTo: (person: LocalText | null) => `Sent to ${person ? f.pick(person) : 'your manager'}`,
    withdrawn: 'Back in your drafts',
    /** For a visitor whose claim waits for a colleague: somebody answers although nobody else is here. */
    demoAnswers: (state: 'submitted' | 'finance_review') =>
      `In the demo ${state === 'submitted' ? 'your manager' : 'finance'} answers after about half a minute.`,
    closedText: 'All of it was on the company card. There is nothing to pay back.',
    onItsWay: 'Approved. It is paid with the next payment.',
    needsFinance: (above: Money) => `Above ${f.money(above)} finance looks at it too.`,
    empty: 'This claim is empty. Add a receipt or move expenses here.',
    gone: 'This claim does not exist any more.',
  },
};
