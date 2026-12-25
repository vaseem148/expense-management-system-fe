import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import yaml from 'js-yaml';

import type { Finding, FindingDetails, MatchReason, ProblemDetails, VatReason } from './codes';
import { words } from './texts';

type Contract = { components: { schemas: Record<string, { enum?: string[] }> } };

const { en, ar } = words;
const aed = (amount: number) => ({ amount, currency: 'AED' });
const meal = { code: 'client_meal', name: { en: 'Meal with clients', ar: 'وجبة مع عملاء' } };
const taxi = { code: 'taxi', name: { en: 'Taxi and public transport', ar: 'سيارة أجرة' } };
const software = { code: 'software', name: { en: 'Software', ar: 'برامج' } };
const layla = { en: 'Layla Haddad', ar: 'ليلى حداد' };
const omar = { en: 'Omar Haddad', ar: 'عمر حداد' };

const finding = (
  code: Finding['code'],
  details: FindingDetails,
  severity: Finding['severity'] = 'warn',
): Finding => ({ code, severity, details });
const said = ({ title, text }: { title: string; text: string }) =>
  [title, text].filter(Boolean).join(' ');

beforeAll(() => jest.useFakeTimers({ now: new Date('2026-12-24T08:00:00Z') }));
afterAll(() => jest.useRealTimers());

describe('what a rule says', () => {
  const overLimit = finding('over_limit', {
    amount: aed(26600),
    limit: aed(20000),
    limitEach: aed(20000),
    over: aed(6600),
    units: 1,
    per: 'person',
  });

  it.each<[string, Finding, Parameters<typeof en.finding>[1], string]>([
    [
      'above the limit for one person',
      overLimit,
      { category: meal },
      'AED 66.00 above your limit. Client meals may cost AED 200.00 per person, this is AED 266.00.',
    ],
    [
      'the same to the approver',
      overLimit,
      { category: meal, owner: layla },
      'AED 66.00 above Layla’s limit. Client meals may cost AED 200.00 per person, this is AED 266.00.',
    ],
    [
      'above the limit for a table of three',
      finding('over_limit', {
        amount: aed(42600),
        limit: aed(36000),
        limitEach: aed(12000),
        over: aed(6600),
        units: 3,
        per: 'person',
      }),
      { category: meal },
      'AED 66.00 above your limit. Client meals may cost AED 120.00 per person, for 3 people AED 360.00. This is AED 426.00.',
    ],
    [
      'above the limit of a day',
      finding('over_limit', { amount: aed(31000), limit: aed(25000), over: aed(6000), per: 'day' }),
      { category: taxi },
      'AED 60.00 above your limit. Taxis may cost AED 250.00 a day, that day it was AED 310.00.',
    ],
    [
      'no receipt',
      finding('receipt_missing', { amount: aed(18600), limit: aed(5000) }, 'stop'),
      {},
      'A receipt is missing. Above AED 50.00 one is needed.',
    ],
    [
      'a category nobody pays for',
      finding('category_blocked', {}, 'stop'),
      { category: { code: 'fine', name: { en: 'Traffic fine', ar: 'مخالفة' } } },
      'The company does not pay for fines. Take it out of the claim.',
    ],
    [
      'a weekend',
      finding('closed_day', { day: '2026-12-19', weekday: 6 }),
      {},
      'Saturday 19 December is a weekend. Say what you worked on.',
    ],
    [
      'a holiday that only informs',
      finding(
        'closed_day',
        { day: '2026-12-02', holiday: { en: 'Eid Al Etihad', ar: 'عيد الاتحاد' } },
        'inform',
      ),
      {},
      'Wednesday 2 December is a public holiday (Eid Al Etihad).',
    ],
    [
      'an old receipt',
      finding('too_old', { day: '2026-10-11', days: 74, maxDays: 60 }),
      {},
      'This receipt is 74 days old. We take them for 60 days.',
    ],
    [
      'the same receipt again',
      finding(
        'duplicate_receipt',
        {
          basis: 'same_purchase',
          other: {
            expenseId: 'x',
            merchant: 'Karak House',
            spentOn: '2026-12-18',
            amount: aed(18600),
            claimNumber: 'C-2026-00412',
          },
        },
        'stop',
      ),
      {},
      'You claimed this receipt before. The same shop, day and amount: Karak House, AED 186.00, 18 Dec, in claim C-2026-00412.',
    ],
    [
      'the receipt of somebody else',
      finding('duplicate_receipt', { basis: 'same_picture', otherPerson: true }, 'stop'),
      {},
      'This receipt is already in another claim. Somebody else handed it in.',
    ],
    [
      'paid with the card',
      finding(
        'paid_by_card',
        { transactionId: 'x', day: '2026-12-21', amount: aed(18600) },
        'stop',
      ),
      {},
      'This was paid with a company card, so there is nothing to pay back. The card paid AED 186.00 on 21 Dec.',
    ],
    [
      'one bill in parts',
      finding('split_purchase', { count: 3, total: aed(135000), limit: aed(50000), days: 1 }),
      { merchant: 'Voltline' },
      '3 receipts from Voltline on one day make AED 1,350.00. Together they are above your limit of AED 500.00.',
    ],
    [
      'much more than usual',
      finding('unusual_amount', { amount: aed(31000), usual: aed(4500), basis: 'person' }),
      { category: taxi },
      'Much more than usual. Your taxis cost about AED 45.00, this one AED 310.00.',
    ],
    [
      'much more than usual, of something one cannot count',
      finding('unusual_amount', { amount: aed(31000), usual: aed(4500), basis: 'person' }),
      { category: software, owner: layla },
      'Much more than usual. For software Layla usually pays about AED 45.00, this time AED 310.00.',
    ],
    [
      'one thing missing',
      finding('incomplete', { fields: ['category'] }, 'stop'),
      {},
      'The category is missing.',
    ],
    [
      'two things missing',
      finding('incomplete', { fields: ['merchant', 'attendees'] }, 'stop'),
      {},
      '2 things are missing. The shop and who was there.',
    ],
  ])('%s', (_, given, about, expected) => {
    expect(said(en.finding(given, about))).toBe(expected);
    const arabic = said(ar.finding(given, about));
    expect(arabic).toMatch(/[\u0600-\u06ff]/);
    expect(arabic).not.toMatch(/undefined|NaN|…|null/);
  });

  it('names at the end of a new expense what is still open', () => {
    expect(en.stillOpen([])).toBe('');
    expect(en.stillOpen(['purpose', 'attendees'])).toBe(
      'Still open before you send it in: what it was for and who was there.',
    );
    expect(ar.stillOpen(['purpose', 'attendees'])).toBe('قبل التقديم أضف: الغرض وأسماء الحاضرين.');
  });

  it('says a printed strip aloud, with what is still open', () => {
    const lacks = 'Still open before you send it in: who was there.';
    const aloud = (toCheck: number, open: string) =>
      en.capture.printedAloud('Karak House', '186 dirhams', '21 December', toCheck, open);
    expect(aloud(0, '')).toBe('Karak House, 186 dirhams, 21 December. Nothing to check.');
    expect(aloud(1, '')).toBe('Karak House, 186 dirhams, 21 December. 1 thing to check.');
    expect(aloud(0, lacks)).toBe(`Karak House, 186 dirhams, 21 December. ${lacks}`);
    expect(aloud(2, lacks)).toBe(
      `Karak House, 186 dirhams, 21 December. 2 things to check. ${lacks}`,
    );
    expect(ar.capture.printedAloud('بيت الكرك', '', '', 0, '')).toBe('بيت الكرك. لا شيء للتحقق.');
    expect(ar.capture.printedAloud('بيت الكرك', '', '', 0, 'قبل التقديم أضف: الغرض.')).toBe(
      'بيت الكرك. قبل التقديم أضف: الغرض.',
    );
  });

  it('speaks of a category it does not know by its name', () => {
    const about = { category: { code: 'gifts', name: { en: 'Gifts', ar: 'هدايا' } } };
    expect(en.finding(finding('category_blocked', {}), about).title).toBe(
      'The company does not pay for Gifts.',
    );
  });

  it('offers a button only where something can be done', () => {
    expect(en.findingButton(finding('over_limit', {}))).toBe('Say why');
    expect(en.findingButton(finding('unusual_amount', {}, 'inform'))).toBeNull();
    expect(en.findingButton(finding('duplicate_receipt', { otherPerson: true }))).toBeNull();
  });

  it('says sums as people say them', () => {
    expect(en.aloud('AED 66.00 above your limit of AED 1,350.50, and AED 1.00.')).toBe(
      '66 dirhams above your limit of 1,350.50 dirhams, and 1 dirham.',
    );
  });
});

describe('VAT', () => {
  const reason = (code: VatReason['code'], article: string | null = null): VatReason => ({
    code,
    basis: 'law',
    article,
  });
  const vat = (
    status: 'recoverable' | 'blocked' | 'evidence_missing' | 'no_vat' | 'review',
    why: VatReason,
  ) => ({
    status,
    onReceipt: aed(886),
    reclaimed: aed(886),
    reasons: [why],
  });

  it('answers in one sentence', () => {
    expect(en.vatOf(vat('recoverable', reason('evidence_ok')))).toBe(
      'The VAT of AED 8.86 can be reclaimed.',
    );
    expect(en.vatOf(vat('blocked', reason('entertainment', 'Reg. 53(1)(a)')), meal)).toBe(
      'VAT on client meals cannot be reclaimed (Article 53(1)(a) of the Executive Regulation).',
    );
    expect(en.vatOf(vat('evidence_missing', reason('trn_missing')))).toBe(
      'The VAT of AED 8.86 cannot be reclaimed yet. The TRN of the shop is not on the receipt.',
    );
    expect(ar.vatOf(vat('blocked', reason('entertainment', 'Reg. 53(1)(a)')), meal)).toBe(
      'لا يمكن استرداد ضريبة وجبات العملاء (المادة 53(1)(أ) من اللائحة التنفيذية).',
    );
  });

  it('names the law', () => {
    expect(en.article('Law 55(1)(a), Reg. 59')).toBe(
      'Article 55(1)(a) of the VAT law and Article 59 of the Executive Regulation',
    );
    expect(en.article('Reg. 54(3), Min. Dec. 256/2026')).toBe(
      'Article 54(3) of the Executive Regulation and Ministerial Decision 256/2026',
    );
    expect(en.article(null)).toBeNull();
    expect(ar.article('Law 55(1)(a)')).toBe('المادة 55(1)(أ) من قانون ضريبة القيمة المضافة');
  });
});

it('says why a receipt fits to a card payment', () => {
  const reasons: [MatchReason, string, string][] = [
    [{ code: 'same_amount' }, 'same amount', 'المبلغ نفسه'],
    [{ code: 'days_apart', days: 1 }, '1 day apart', 'فرق يوم'],
    [{ code: 'days_apart', days: 3 }, '3 days apart', 'فرق 3 أيام'],
    [
      { code: 'tip', difference: aed(200) },
      'AED 2.00 more on the card (tip)',
      '2.00 درهم أكثر على البطاقة (إكرامية)',
    ],
    [{ code: 'similar_merchant', percent: 70 }, 'name fits a little', 'الاسم قريب'],
  ];
  for (const [reason, english, arabic] of reasons)
    expect([en.matchReason(reason), ar.matchReason(reason)]).toEqual([english, arabic]);
});

it('explains problems with their numbers', () => {
  const cases: [Parameters<typeof en.problem>[0]['code'], ProblemDetails, string][] = [
    ['too_many_requests', { seconds: 42 }, 'Too many tries. Wait 42 seconds, then try again.'],
    ['too_many_requests', { seconds: 300 }, 'Too many tries. Wait 5 minutes, then try again.'],
    ['too_many_requests', { seconds: 61 }, 'Too many tries. Wait 2 minutes, then try again.'],
    ['too_large', { limit: 10_485_760 }, 'This is too big. The limit is 10 MB.'],
    ['stopped_by_rules', { count: 2 }, 'The rules stop 2 expenses of this claim.'],
    ['justification_needed', { count: 1 }, '1 expense needs a sentence that says why.'],
    ['manager_needed', { count: 6 }, '6 people report to this person. Choose who takes over.'],
    ['no_network', {}, 'No network. Try again when you are online.'],
  ];
  for (const [code, details, sentence] of cases)
    expect(en.problem({ code, details })).toBe(sentence);
  expect(ar.problem({ code: 'too_many_requests', details: { seconds: 120 } })).toBe(
    'محاولات كثيرة. انتظر دقيقتين ثم حاول مجدداً.',
  );
  expect(en.fieldProblem({ code: 'too_small', limit: 100 }, 'AED')).toBe('At least AED 1.00.');
  expect(en.fieldProblem({ code: 'too_long', limit: 300 })).toBe('At most 300 characters.');
});

it('tells what happened and who did it', () => {
  const by = { id: '1', name: omar };
  expect(en.happened({ kind: 'manager_approved', by })).toBe('Omar Haddad approved it');
  expect(en.happened({ kind: 'submitted', by }, '1')).toBe('You sent it in');
  expect(ar.happened({ kind: 'manager_approved', by })).toBe('اعتُمدت بواسطة عمر حداد');
  expect(ar.happened({ kind: 'submitted', by }, '1')).toBe('قُدّمت بواسطتك');
  expect(en.decidedMeanwhile('manager_approved', omar, '2026-12-24T10:02:00Z')).toBe(
    'Omar Haddad approved this at 14:02.',
  );
  const approved = {
    kind: 'claim_approved',
    by: { name: omar },
    about: 'Riyadh kick-off trip',
    amount: aed(231000),
  } as const;
  expect(en.activityLine(approved)).toBe(
    'Omar Haddad approved “Riyadh kick-off trip”, AED 2,310.00',
  );
  expect(ar.activityLine(approved)).toBe(
    'اعتُمدت «\u2068Riyadh kick-off trip\u2069» بواسطة عمر حداد، 2,310.00 درهم',
  );
  expect(
    en.activityLine({ kind: 'rule_changed', by: null, about: 'receipt_missing', amount: null }),
  ).toBe('Masroof changed the rule “Receipt needed”');
  // Nobody has to be named: the bank tells us about it, not the person with the card.
  expect(
    en.activityLine({ kind: 'card_paid', by: null, about: 'KITE AND KETTLE', amount: aed(45800) }),
  ).toBe('A company card paid at KITE AND KETTLE, AED 458.00');
});

describe('the contract', () => {
  const contract = yaml.load(readFileSync(join(__dirname, '../../api/openapi.yaml'), 'utf8'), {
    schema: yaml.JSON_SCHEMA,
  }) as Contract;
  const whole = /^(?!.*(undefined|NaN|null|\[object)).+$/;

  /** Every object in the examples of the contract that looks like the wanted one. */
  function inExamples<Wanted>(fits: (one: Record<string, unknown>) => boolean): Wanted[] {
    const found: Wanted[] = [];
    const walk = (one: unknown, inExample: boolean) => {
      if (Array.isArray(one)) return one.forEach((item) => walk(item, inExample));
      if (!one || typeof one !== 'object') return;
      if (inExample && fits(one as Record<string, unknown>)) found.push(one as Wanted);
      for (const [key, value] of Object.entries(one))
        walk(value, inExample || key === 'example' || key === 'examples');
    };
    walk(contract, false);
    return found;
  }

  it('has no problem that the app cannot put into a sentence', () => {
    const codes = contract.components.schemas.ProblemCode!.enum!;
    expect(codes.length).toBeGreaterThan(25);
    for (const t of [en, ar])
      for (const code of codes) expect(t.problem({ code: code as 'internal' })).toMatch(whole);
  });

  it('has no finding that the app cannot put into a sentence', () => {
    const findings = inExamples<Finding>((one) => 'severity' in one && 'details' in one);
    expect(findings.length).toBeGreaterThan(2);
    for (const t of [en, ar])
      for (const one of findings)
        expect(said(t.finding(one, { category: meal, merchant: 'Careem' }))).toMatch(whole);
  });

  it('has no reason about the VAT or a card payment that the app cannot say', () => {
    const vat = inExamples<VatReason>((one) => 'basis' in one && 'article' in one);
    const match = inExamples<{ reasons: MatchReason[] }>(
      (one) => 'score' in one && 'reasons' in one,
    );
    expect(Math.min(vat.length, match.length)).toBeGreaterThan(2);
    for (const t of [en, ar]) {
      for (const one of vat) expect(t.vatReason(one)).toMatch(whole);
      for (const { reasons } of match)
        for (const one of reasons) expect(t.matchReason(one)).toMatch(whole);
    }
  });
});
