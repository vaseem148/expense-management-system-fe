import type {
  ActivityKind,
  FieldCode,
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
} from '../codes';
import type { FindingAbout, sentences as english } from '../en/sentences';
import { formatsOf, type LocalText, type Money } from '../format';
import { countedArabic } from '../plural';

const f = formatsOf('ar');

const money = (sum: Money | undefined) => (sum ? f.money(sum) : '…');
const first = (name: LocalText) => f.safe(f.firstName(name));
const full = (name: LocalText) => f.safe(f.pick(name));

/** The categories as one speaks of them, always with the article: "حد الفنادق". */
const spokenCategories: Record<string, string> = {
  client_meal: 'وجبات العملاء',
  travel_meal: 'وجبات السفر',
  hotel: 'الفنادق',
  flight: 'الرحلات الجوية',
  taxi: 'سيارات الأجرة',
  fuel_parking: 'الوقود والمواقف',
  software: 'البرامج',
  office: 'اللوازم المكتبية',
  equipment: 'الأجهزة',
  phone: 'الهاتف والإنترنت',
  training: 'الدورات',
  team_event: 'فعاليات الفريق',
  government_fee: 'الرسوم الحكومية',
  fine: 'المخالفات',
};
const speak = (category: FindingAbout['category']): string =>
  category ? (spokenCategories[category.code] ?? f.quote(f.pick(category.name))) : 'هذه الفئة';

/** After a preposition the dual changes: "لشخصين". */
const forPeople = countedArabic({
  zero: 'بلا أشخاص',
  one: 'لشخص واحد',
  two: 'لشخصين',
  few: 'لـ # أشخاص',
  many: 'لـ # شخصاً',
  other: 'لـ # شخص',
});
const forNights = countedArabic({
  zero: 'بلا مبيت',
  one: 'لليلة واحدة',
  two: 'لليلتين',
  few: 'لـ # ليالٍ',
  many: 'لـ # ليلة',
  other: 'لـ # ليلة',
});
const receipts = countedArabic({
  zero: 'إيصالات',
  one: 'إيصال واحد',
  two: 'إيصالان',
  few: '# إيصالات',
  many: '# إيصالاً',
  other: '# إيصال',
});
const days = countedArabic({
  zero: 'أقل من يوم',
  one: 'يوم واحد',
  two: 'يومان',
  few: '# أيام',
  many: '# يوماً',
  other: '# يوم',
});
const untilDays = countedArabic({
  zero: 'في يومها فقط',
  one: 'حتى يوم واحد',
  two: 'حتى يومين',
  few: 'حتى # أيام',
  many: 'حتى # يوماً',
  other: 'حتى # يوم',
});

const missingField: Record<NonNullable<FindingDetails['fields']>[number], string> = {
  merchant: 'المتجر',
  category: 'الفئة',
  purpose: 'الغرض',
  attendees: 'أسماء الحاضرين',
  units: 'العدد',
};

const findings: Record<
  FindingCode,
  (
    details: FindingDetails,
    about: FindingAbout,
    severity: 'stop' | 'warn' | 'inform',
  ) => { title: string; text: string }
> = {
  over_limit: (d, about) => {
    const limit = `حدّ ${speak(about.category)}`;
    const units = d.units ?? 1;
    const text = {
      expense: `${limit} ${money(d.limit)}، وهذا ${money(d.amount)}.`,
      day: `${limit} ${money(d.limit)} في اليوم، وبلغ المجموع في ذلك اليوم ${money(d.amount)}.`,
      person:
        units > 1
          ? `${limit} ${money(d.limitEach)} للشخص، أي ${money(d.limit)} ${forPeople(units)}. والمبلغ هنا ${money(d.amount)}.`
          : `${limit} ${money(d.limitEach ?? d.limit)} للشخص، وهذا ${money(d.amount)}.`,
      night:
        units > 1
          ? `${limit} ${money(d.limitEach)} لليلة، أي ${money(d.limit)} ${forNights(units)}. والمبلغ هنا ${money(d.amount)}.`
          : `${limit} ${money(d.limitEach ?? d.limit)} لليلة، وهذا ${money(d.amount)}.`,
    }[d.per ?? 'expense'];
    return {
      title: `أعلى من ${about.owner ? `حدّ ${first(about.owner)}` : 'حدّك'} بـ ${money(d.over)}.`,
      text,
    };
  },
  receipt_missing: (d) => ({
    title: 'الإيصال ناقص.',
    text: `كل ما يتجاوز ${money(d.limit)} يحتاج إلى إيصال.`,
  }),
  category_blocked: (_, about) => ({
    title: `الشركة لا تتحمّل ${speak(about.category)}.`,
    text: about.owner ? '' : 'أخرجه من المطالبة.',
  }),
  closed_day: (d, about, severity) => {
    const day = d.day ? f.fullDay(d.day) : 'هذا اليوم';
    return {
      title: d.holiday
        ? `${day} عطلة رسمية (${f.pick(d.holiday)}).`
        : `${day} من عطلة نهاية الأسبوع.`,
      text: about.owner || severity === 'inform' ? '' : 'اذكر العمل الذي أنجزته.',
    };
  },
  too_old: (d) => ({
    title: `مضى على هذا الإيصال ${days(d.days ?? 0)}.`,
    text: `نقبل الإيصالات ${untilDays(d.maxDays ?? 0)}.`,
  }),
  duplicate_receipt: (d, about) => {
    if (!d.other)
      return {
        title: 'هذا الإيصال ضمن مطالبة أخرى.',
        text: d.otherPerson ? 'قدّمه شخص آخر.' : '',
      };
    const same = {
      same_file: 'الملف نفسه',
      same_picture: 'الصورة نفسها',
      same_invoice: 'رقم الفاتورة نفسه',
      same_purchase: 'المتجر واليوم والمبلغ نفسها',
      person: 'الإيصال نفسه',
      company: 'الإيصال نفسه',
    }[d.basis ?? 'same_file'];
    const claim = d.other.claimNumber ? `، في المطالبة ${f.safe(d.other.claimNumber)}` : '';
    const shop = d.other.merchant ? f.safe(d.other.merchant) : 'بلا متجر';
    return {
      title: about.owner
        ? `سبق أن قُدّم هذا الإيصال بواسطة ${first(about.owner)}.`
        : 'سبق أن قدّمت هذا الإيصال.',
      text: `${same}: ${shop}، ${money(d.other.amount)}، ${f.day(d.other.spentOn)}${claim}.`,
    };
  },
  paid_by_card: (d) => ({
    title: 'دُفع هذا ببطاقة الشركة، فلا شيء يُرد.',
    text: d.amount && d.day ? `خصمت البطاقة ${money(d.amount)} في ${f.day(d.day)}.` : '',
  }),
  split_purchase: (d, about) => {
    const shop = about.merchant ? `من ${f.safe(about.merchant)}` : 'من متجر واحد';
    const span = (d.days ?? 1) <= 1 ? 'في يوم واحد' : `خلال ${days(d.days ?? 1)}`;
    return {
      title: `${receipts(d.count ?? 0)} ${shop} ${span}، ومجموعها ${money(d.total)}.`,
      text: `وهي معاً أعلى من ${about.owner ? 'الحد البالغ' : 'حدّك البالغ'} ${money(d.limit)}.`,
    };
  },
  unusual_amount: (d, about) => {
    const who =
      d.basis === 'company'
        ? 'الإنفاق المعتاد هنا'
        : about.owner
          ? `إنفاق ${first(about.owner)} المعتاد`
          : 'إنفاقك المعتاد';
    return {
      title: 'أعلى بكثير من المعتاد.',
      text: `${who} على ${speak(about.category)} نحو ${money(d.usual)}، وهذه المرة ${money(d.amount)}.`,
    };
  },
  incomplete: (d) => {
    const missing = (d.fields ?? []).map((field) => missingField[field]);
    return {
      title: missing.length ? `بيانات ناقصة: ${f.list(missing)}.` : 'بعض البيانات ناقصة.',
      text: '',
    };
  },
};

const severityWord = { stop: 'يمنع الإرسال', warn: 'للتحقق', inform: 'للعلم' };

const findingButtons: Record<FindingCode, string> = {
  over_limit: 'اذكر السبب',
  receipt_missing: 'أضف الإيصال',
  category_blocked: 'أخرجه',
  closed_day: 'اذكر السبب',
  too_old: 'اذكر السبب',
  duplicate_receipt: 'أظهر الأول',
  paid_by_card: 'اربطه بالعملية',
  split_purchase: 'اذكر السبب',
  unusual_amount: 'اذكر السبب',
  incomplete: 'أكمل البيانات',
};

const vatReasons: Record<VatReasonCode, (reason: VatReason) => string> = {
  evidence_ok: () => 'الفاتورة الضريبية مستوفية لكل ما يلزم.',
  not_a_tax_invoice: () => 'لا توجد فاتورة ضريبية له.',
  trn_missing: () => 'رقم التسجيل الضريبي للمتجر غير مذكور على الإيصال.',
  trn_wrong: () => 'رقم التسجيل الضريبي على الإيصال ليس من 15 رقماً.',
  vat_not_shown: () => 'لا يذكر الإيصال الضريبة كمبلغ.',
  vat_sum_wrong: (r) =>
    r.expected && r.found
      ? `حساب الضريبة لا يصح: 5% تساوي ${money(r.expected)}، والمذكور ${money(r.found)}.`
      : 'الضريبة على الإيصال ليست 5% من المبلغ.',
  full_invoice_needed: (r) =>
    `ما يتجاوز ${money(r.limit)} لا تكفيه فاتورة مبسطة، بل يحتاج إلى فاتورة كاملة.`,
  cash_above_limit: (r) =>
    `دُفع نقداً، وما يتجاوز ${money(r.limit)} نقداً لا تُسترد ضريبته منذ 1 يناير 2027.`,
  entertainment: () => 'ضيافة الضيوف لا تُسترد ضريبتها.',
  staff_benefit: () => 'كان لمنفعة شخصية للموظفين.',
  exempt_transport: () => 'نقل الركاب داخل الدولة معفى من الضريبة.',
  zero_rated: () => 'النقل الدولي ضريبته 0%.',
  outside_scope: () => 'الرسوم الحكومية والمخالفات خارج نطاق الضريبة.',
  foreign_supplier: () => 'المورّد خارج الإمارات، فلا ضريبة إماراتية عليه.',
  travel_need: () => 'الفندق والطعام في رحلة العمل من ضرورات العمل، لا ضيافة.',
  mixed_use: () => 'قد يكون جزء منه شخصياً، وعلى المالية النظر فيه.',
  recipient_unchecked: () => 'يجب أن تحمل الفاتورة الكاملة اسم شركتنا، ولم يتحقق أحد من ذلك بعد.',
  decided: () => 'قررت المالية ذلك.',
};

const waitSeconds = countedArabic({
  zero: 'لحظات',
  one: 'ثانية واحدة',
  two: 'ثانيتين',
  few: '# ثوانٍ',
  many: '# ثانية',
  other: '# ثانية',
});
const waitMinutes = countedArabic({
  zero: 'لحظات',
  one: 'دقيقة واحدة',
  two: 'دقيقتين',
  few: '# دقائق',
  many: '# دقيقة',
  other: '# دقيقة',
});

const problems: Record<
  ProblemCode | 'no_network' | 'no_answer',
  (details: ProblemDetails) => string
> = {
  no_network: () => 'لا توجد شبكة. حاول مجدداً عند عودة الاتصال.',
  no_answer: () => 'لم يُجب الخادم. حاول مجدداً.',
  bad_request: () => 'لم يفهم الخادم هذا الطلب. أعد تحميل الصفحة.',
  signed_out: () => 'انتهت جلستك. سجّل الدخول من جديد.',
  wrong_credentials: () => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  forbidden: () => 'هذا غير متاح لك.',
  demo_shared: () => 'هذا من الشركة المشتركة، يمكنك الاطلاع عليه دون تغييره.',
  not_found: () => 'لم يعد هذا موجوداً، أو أنه ليس متاحاً لك.',
  stale: () => 'سبقك شخص آخر. أنت ترى الحالة الجديدة الآن.',
  wrong_state: () => 'لم يعد هذا ممكناً. أنت ترى الحالة الجديدة الآن.',
  own_claim: () => 'هذه مطالبتك أنت، ويقرر فيها شخص آخر.',
  already_claimed: (d) =>
    countedArabic({
      zero: 'هذا المصروف ضمن مطالبة أخرى.',
      one: 'هذا المصروف ضمن مطالبة أخرى.',
      two: 'اثنان من هذه المصاريف ضمن مطالبة أخرى.',
      few: '# من هذه المصاريف ضمن مطالبة أخرى.',
      many: '# من هذه المصاريف ضمن مطالبة أخرى.',
      other: '# من هذه المصاريف ضمن مطالبة أخرى.',
    })(d.expenseIds?.length ?? 1),
  already_matched: () => 'رُبط هذا الإيصال للتو بعملية أخرى.',
  receipt_in_use: () => 'هذا الإيصال تابع لمصروف آخر.',
  stopped_by_rules: (d) =>
    countedArabic({
      zero: 'القواعد توقف هذه المطالبة.',
      one: 'القواعد توقف مصروفاً واحداً في هذه المطالبة.',
      two: 'القواعد توقف مصروفين في هذه المطالبة.',
      few: 'القواعد توقف # مصاريف في هذه المطالبة.',
      many: 'القواعد توقف # مصروفاً في هذه المطالبة.',
      other: 'القواعد توقف # مصروف في هذه المطالبة.',
    })(d.count ?? d.expenseIds?.length ?? 1),
  justification_needed: (d) =>
    countedArabic({
      zero: 'اذكر السبب أولاً.',
      one: 'مصروف واحد يحتاج إلى جملة تذكر السبب.',
      two: 'مصروفان يحتاجان إلى جملة تذكر السبب.',
      few: '# مصاريف تحتاج إلى جملة تذكر السبب.',
      many: '# مصروفاً تحتاج إلى جملة تذكر السبب.',
      other: '# مصروف تحتاج إلى جملة تذكر السبب.',
    })(d.count ?? d.expenseIds?.length ?? 1),
  empty_claim: () => 'هذه المطالبة فارغة. أضف إيصالاً أو انقل إليها مصاريف.',
  iban_missing: (d) =>
    countedArabic({
      zero: 'لا حساب بنكياً مسجّلاً.',
      one: 'شخص واحد بلا حساب بنكي مسجّل.',
      two: 'شخصان بلا حساب بنكي مسجّل.',
      few: '# أشخاص بلا حساب بنكي مسجّل.',
      many: '# شخصاً بلا حساب بنكي مسجّل.',
      other: '# شخص بلا حساب بنكي مسجّل.',
    })(d.personIds?.length ?? 1),
  email_taken: () => 'هذا البريد مستخدم لدى شخص آخر.',
  manager_needed: (d) =>
    countedArabic({
      zero: 'اختر من يحل محله.',
      one: 'شخص واحد تابع له. اختر من يحل محله.',
      two: 'شخصان تابعان له. اختر من يحل محله.',
      few: '# أشخاص تابعون له. اختر من يحل محله.',
      many: '# شخصاً تابعون له. اختر من يحل محله.',
      other: '# شخص تابعون له. اختر من يحل محله.',
    })(d.count ?? 1),
  last_admin: () => 'يجب أن يبقى مسؤول نظام واحد على الأقل.',
  demo_off: () => 'النسخة التجريبية متوقفة هنا. ادخل بالبريد الإلكتروني.',
  too_large: (d) =>
    d.limit ? `هذا أكبر من اللازم. الحد ${f.megabytes(d.limit)}.` : 'هذا أكبر من اللازم.',
  wrong_media: () => `لا يمكننا فتح هذا النوع من الملفات. نحتاج إلى صورة أو ملف ${f.safe('PDF')}.`,
  invalid: () => 'هناك ما يحتاج إلى تصحيح. انظر إلى الحقول المحددة.',
  unreadable_file: (d) =>
    d.limit
      ? `صفحات هذا الملف كثيرة. الحد ${d.limit}.`
      : 'لا يمكن فتح هذا الملف. قد يكون تالفاً أو محمياً بكلمة مرور.',
  key_reused: () => 'أُرسل هذا من قبل. أعد تحميل الصفحة.',
  too_many_requests: (d) => {
    const seconds = d.seconds ?? 60;
    const wait = seconds < 60 ? waitSeconds(seconds) : waitMinutes(Math.ceil(seconds / 60));
    return `محاولات كثيرة. انتظر ${wait} ثم حاول مجدداً.`;
  },
  internal: () => 'حدث خلل لدينا. حاول مجدداً.',
  database_down: () => 'قاعدة البيانات لا تستجيب. حاول مجدداً بعد لحظات.',
};

const fieldProblems: Record<FieldCode, (limit: string | null) => string> = {
  required: () => 'هذا الحقل مطلوب.',
  unknown: () => 'لا نعرف هذه القيمة.',
  wrong_type: () => 'هذه القيمة لا تناسب هنا.',
  format: () => 'هذا لا يبدو صحيحاً.',
  too_small: (limit) => (limit ? `${limit} على الأقل.` : 'هذا أقل من اللازم.'),
  too_large: (limit) => (limit ? `${limit} على الأكثر.` : 'هذا أكثر من اللازم.'),
  too_short: (limit) => (limit ? `عدد الأحرف ${limit} على الأقل.` : 'هذا أقصر من اللازم.'),
  too_long: (limit) => (limit ? `عدد الأحرف ${limit} على الأكثر.` : 'هذا أطول من اللازم.'),
  too_many: (limit) => (limit ? `${limit} على الأكثر.` : 'العدد أكبر من اللازم.'),
  not_allowed: () => 'هذا غير ممكن هنا.',
  in_future: () => 'هذا اليوم لم يأتِ بعد.',
  does_not_exist: () => 'لم يعد هذا موجوداً.',
};

const apart = countedArabic({
  zero: 'اليوم نفسه',
  one: 'فرق يوم',
  two: 'فرق يومين',
  few: 'فرق # أيام',
  many: 'فرق # يوماً',
  other: 'فرق # يوم',
});

const matchReasons: Record<MatchReasonCode, (reason: MatchReason) => string> = {
  same_amount: () => 'المبلغ نفسه',
  tip: (r) => `${r.difference ? f.money(r.difference) : 'قليل'} أكثر على البطاقة (إكرامية)`,
  currency_gap: () => 'المبلغ مطابق بعد التحويل',
  amount_differs: (r) => (r.difference ? `فرق ${f.money(r.difference)}` : 'مبلغ مختلف'),
  same_day: () => 'اليوم نفسه',
  days_apart: (r) => apart(r.days ?? 1),
  same_merchant: () => 'الاسم مطابق',
  similar_merchant: () => 'الاسم قريب',
  other_merchant: () => 'الاسم مختلف',
  another_candidate: () => 'إيصال آخر مناسب بقدر مقارب',
};

/**
 * Who did it stands at the end and the verb belongs to the thing, not to the person: Arabic verbs would otherwise have to know
 * whether "سارة خان" is a woman or a man, and the app does not.
 */
const by = (who: string | null, mine = false) =>
  mine ? 'بواسطتك' : who === null ? 'تلقائياً' : `بواسطة ${who}`;

const history: Record<HistoryKind, string> = {
  created: 'أُنشئت المطالبة',
  submitted: 'قُدّمت',
  withdrawn: 'سُحبت',
  manager_approved: 'اعتُمدت',
  finance_approved: 'اعتُمدت في المالية',
  changes_requested: 'طُلب تعديلها',
  rejected: 'رُفضت',
  commented: 'تعليق',
  in_payment: 'أُدرجت في دفعة',
  payment_cancelled: 'أُلغيت الدفعة',
  paid: 'دُفعت',
  closed: 'أُغلقت لأن كل مبلغها على بطاقة الشركة',
};

const activities: Record<ActivityKind, (about: string) => string> = {
  expense_created: (about) => `أُضيف مصروف لدى ${about}`,
  claim_submitted: (about) => `قُدّمت ${about}`,
  claim_withdrawn: (about) => `سُحبت ${about}`,
  claim_approved: (about) => `اعتُمدت ${about}`,
  claim_sent_back: (about) => `طُلب تعديل ${about}`,
  claim_rejected: (about) => `رُفضت ${about}`,
  claim_commented: (about) => `كُتب تعليق على ${about}`,
  payment_created: (about) => `أُنشئت الدفعة ${about}`,
  payment_paid: (about) => `سُجّل دفع ${about}`,
  payment_cancelled: (about) => `أُلغيت الدفعة ${about}`,
  card_paid: (about) => `دُفع ببطاقة الشركة لدى ${about}`,
  card_matched: (about) => `رُبطت العملية لدى ${about} بإيصالها`,
  card_unmatched: (about) => `فُصلت العملية لدى ${about} عن إيصالها`,
  card_private: (about) => `سُجّلت العملية لدى ${about} كإنفاق شخصي`,
  repayment_settled: (about) => `سُوّي الإنفاق الشخصي لدى ${about}`,
  vat_decided: (about) => `تقرّر شأن ضريبة ${about}`,
  budget_changed: (about) => `عُدّلت ميزانية ${about}`,
  rule_changed: (about) => `عُدّلت قاعدة ${about}`,
  person_created: (about) => `أُضيف إلى الموظفين ${about}`,
  person_changed: (about) => `عُدّلت بيانات ${about}`,
};
const quoted: ReadonlySet<ActivityKind> = new Set([
  'claim_submitted',
  'claim_withdrawn',
  'claim_approved',
  'claim_sent_back',
  'claim_rejected',
  'claim_commented',
] satisfies ActivityKind[]);

const ruleName: Record<RuleCode, string> = {
  over_limit: 'الحدود',
  receipt_missing: 'الإيصال مطلوب',
  category_blocked: 'ما لا يُدفع',
  closed_day: 'نهاية الأسبوع والعطل',
  too_old: 'قديم جداً',
  duplicate_receipt: 'الإيصال نفسه مرتين',
  paid_by_card: 'مدفوع بالبطاقة',
  split_purchase: 'عملية شراء مجزأة',
  unusual_amount: 'أعلى بكثير من المعتاد',
};

/** Paragraphs carry Latin letters in the contract: 53(1)(a) is 53(1)(أ) in the Arabic text of the law. */
const letters: Record<string, string> = { a: 'أ', b: 'ب', c: 'ج', d: 'د', e: 'هـ', f: 'و' };
const article = (reference: string): string =>
  f.list(
    reference.split(', ').map((part) => {
      const [, book, number = ''] = part.match(/^(Law|Reg\.|Min\. Dec\.) (.+)$/) ?? [];
      const paragraph = number.replace(
        /\(([a-f])\)/g,
        (_, letter: string) => `(${letters[letter]})`,
      );
      if (book === 'Law') return `المادة ${paragraph} من قانون ضريبة القيمة المضافة`;
      if (book === 'Reg.') return `المادة ${paragraph} من اللائحة التنفيذية`;
      return book ? `القرار الوزاري ${number.replace('/', ' لسنة ')}` : f.safe(part);
    }),
  );

export const sentences: typeof english = {
  finding: (finding, about = {}) => ({
    word: severityWord[finding.severity],
    ...findings[finding.code](finding.details, about, finding.severity),
  }),
  findingButton: ({ code, severity, details }) => {
    if (code === 'duplicate_receipt' && !details.other) return null;
    const label = findingButtons[code];
    return severity === 'inform' && label === 'اذكر السبب' ? null : label;
  },
  stillOpen: (fields) =>
    fields.length > 0
      ? `قبل التقديم أضف: ${f.list(fields.map((field) => missingField[field]))}.`
      : '',
  findingCounts: ({ stop, warn }) =>
    [stop ? `${stop} يمنع الإرسال` : '', warn ? `${warn} للتحقق` : ''].filter(Boolean).join('، '),
  aloud: (sentence) => sentence,

  vatReason: (reason) => vatReasons[reason.code](reason),
  article: (reference) => (reference ? article(reference) : null),
  vatOf: (vat, category) => {
    const why = vat.reasons[0] ? vatReasons[vat.reasons[0].code](vat.reasons[0]) : '';
    const law = vat.reasons[0]?.article ? ` (${article(vat.reasons[0].article)})` : '';
    return {
      recoverable: `يمكن استرداد ضريبة قدرها ${f.money(vat.reclaimed)}.`,
      blocked: `لا يمكن استرداد ضريبة ${speak(category)}${law}.`,
      evidence_missing: `لا يمكن استرداد ضريبة قدرها ${f.money(vat.onReceipt)} بعد. ${why}`,
      no_vat: why || 'لا ضريبة عليه.',
      review: `على المالية أن تقرر بشأن ضريبة قدرها ${f.money(vat.onReceipt)}.`,
    }[vat.status].trim();
  },

  matchReason: (reason) => matchReasons[reason.code](reason),

  problem: (problem) => problems[problem.code](problem.details ?? {}),
  fieldProblem: ({ code, limit }, currency) => {
    if (limit === undefined) return fieldProblems[code](null);
    return fieldProblems[code](currency ? f.money({ amount: limit, currency }) : f.number(limit));
  },

  happened: (entry, myId) => {
    const mine = entry.by !== null && entry.by.id === myId;
    const who = entry.by ? full(entry.by.name) : null;
    if (entry.kind === 'closed') return history.closed;
    if (entry.kind === 'commented') return mine ? 'تعليق منك' : `تعليق من ${who ?? 'مصروف'}`;
    return `${history[entry.kind]} ${by(who, mine)}`;
  },
  decidedMeanwhile: (kind, person, moment) => {
    const what: Partial<Record<HistoryKind, string>> = {
      manager_approved: 'اعتُمدت',
      finance_approved: 'اعتُمدت',
      changes_requested: 'طُلب تعديلها',
      rejected: 'رُفضت',
      withdrawn: 'سُحبت',
      in_payment: 'أُدرجت في دفعة',
      paid: 'دُفعت',
    };
    return `${what[kind] ?? 'تغيّرت'} ${by(person ? full(person) : null)} الساعة ${f.time(moment)}.`;
  },

  activityLine: (entry) => {
    const about =
      entry.kind === 'rule_changed'
        ? `«${ruleName[entry.about as RuleCode] ?? f.safe(entry.about)}»`
        : quoted.has(entry.kind)
          ? f.quote(entry.about)
          : f.safe(entry.about);
    // A card payment comes from the bank, so nobody is named.
    const who = entry.kind === 'card_paid' ? '' : ` ${by(entry.by ? full(entry.by.name) : null)}`;
    const line = `${activities[entry.kind](about)}${who}`;
    return entry.amount ? `${line}، ${f.money(entry.amount)}` : line;
  },

  ruleName,
};
