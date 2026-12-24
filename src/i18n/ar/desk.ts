import type { desk as english } from '../en/desk';
import { formatsOf, type LocalText, type Money } from '../format';
import { countedArabic } from '../plural';

const f = formatsOf('ar');

const first = (name: LocalText) => f.safe(f.firstName(name));
const full = (name: LocalText) => f.safe(f.pick(name));
/** Only the figure of a sum in dirhams, where the sentence has named the currency already. */
const bare = (sum: Money) => f.roughly(sum).replace(/ درهم$/, '');

const claims = countedArabic({
  zero: 'لا مطالبات',
  one: 'مطالبة واحدة',
  two: 'مطالبتان',
  few: '# مطالبات',
  many: '# مطالبة',
  other: '# مطالبة',
});
const expenses = countedArabic({
  zero: 'لا مصاريف',
  one: 'مصروف واحد',
  two: 'مصروفان',
  few: '# مصاريف',
  many: '# مصروفاً',
  other: '# مصروف',
});
const forPeople = countedArabic({
  zero: 'بلا أشخاص',
  one: 'لشخص واحد',
  two: 'لشخصين',
  few: 'لـ # أشخاص',
  many: 'لـ # شخصاً',
  other: 'لـ # شخص',
});
/** After a preposition: "خلال يومين". */
const days = countedArabic({
  zero: 'اليوم نفسه',
  one: 'يوم واحد',
  two: 'يومين',
  few: '# أيام',
  many: '# يوماً',
  other: '# يوم',
});

export const desk: typeof english = {
  approvals: {
    title: 'الاعتمادات',
    line: (count, total) => `${claims(count)}، ${f.money(total)}`,
    clean: countedArabic({
      zero: 'لا مطالبات سليمة',
      one: 'مطالبة واحدة سليمة',
      two: 'مطالبتان سليمتان',
      few: '# مطالبات سليمة',
      many: '# مطالبة سليمة',
      other: '# مطالبة سليمة',
    }),
    cleanText: (total) => `مجموعها ${f.money(total)}. كل الإيصالات موجودة، وكلها ضمن القواعد.`,
    approveThese: countedArabic({
      zero: 'اختر ما تعتمده',
      one: 'اعتمد هذه المطالبة',
      two: 'اعتمد المطالبتين',
      few: 'اعتمد هذه الـ #',
      many: 'اعتمد هذه الـ #',
      other: 'اعتمد هذه الـ #',
    }),
    approvedTogether: countedArabic({
      zero: 'لم تُعتمد أي مطالبة',
      one: 'اعتُمدت مطالبة واحدة',
      two: 'اعتُمدت مطالبتان',
      few: 'اعتُمدت # مطالبات',
      many: 'اعتُمدت # مطالبة',
      other: 'اعتُمدت # مطالبة',
    }),
    leftOver: countedArabic({
      zero: 'لم تتغير أي مطالبة.',
      one: 'تغيّرت مطالبة واحدة في الأثناء، وهي بانتظارك أدناه.',
      two: 'تغيّرت مطالبتان في الأثناء، وهما بانتظارك أدناه.',
      few: 'تغيّرت # مطالبات في الأثناء، وهي بانتظارك أدناه.',
      many: 'تغيّرت # مطالبة في الأثناء، وهي بانتظارك أدناه.',
      other: 'تغيّرت # مطالبة في الأثناء، وهي بانتظارك أدناه.',
    }),
    lookAtThese: 'تحتاج إلى نظرة',
    more: countedArabic({
      zero: 'لا مزيد',
      one: 'وملاحظة أخرى',
      two: 'وملاحظتان أخريان',
      few: 'و# ملاحظات أخرى',
      many: 'و# ملاحظة أخرى',
      other: 'و# ملاحظة أخرى',
    }),
    since: (count, moment) => `${expenses(count)} · بانتظارك منذ ${f.nearDay(f.dayOf(moment))}`,
    approvedBy: (person) => `اعتُمدت بواسطة ${full(person)}`,
    decidedToday: 'تقرّرت اليوم',
    empty: 'لا شيء بانتظارك.',
    emptySince: (moment) => `لا شيء بانتظارك. آخر مطالبة مرّت الساعة ${f.time(moment)}.`,
    pickOne: 'اختر مطالبة لتقرر فيها.',
  },

  approval: {
    title: 'اعتماد مطالبة',
    position: (grade, department) => `${grade}، ${department}`,
    summary: (count, period) => [expenses(count), period].filter(Boolean).join('، '),
    odd: 'ما يستدعي الانتباه',
    clean: 'كل الإيصالات موجودة، وكلها ضمن القواعد.',
    receipts: 'الإيصالات',
    receiptOf: (at, all) => `الإيصال ${at} من ${all}`,
    budget: 'الميزانية',
    after: (department, left, month) =>
      left.amount < 0
        ? `بعد هذه المطالبة يتجاوز قسم ${f.safe(department)} ميزانيته في ${f.monthName(month)} بـ ${f.money({ ...left, amount: -left.amount })}.`
        : `بعد هذه المطالبة يبقى لقسم ${f.safe(department)} ${f.money(left)} في ${f.monthName(month)}.`,
    noBudget: (department, month) =>
      `لا ميزانية لقسم ${f.safe(department)} في ${f.monthName(month)}.`,
    thisClaim: 'هذه المطالبة',

    approve: (sum) => `اعتمد ${f.money(sum)}`,
    ask: 'اطلب تعديلاً',
    reject: 'ارفض',
    whatToChange: (person) => `ما التعديل المطلوب من ${first(person)}؟`,
    readyQuestions: ['من كان على الطاولة؟', 'لا يمكن قراءة الإيصال', 'يُرجى فصل المشتريات الشخصية'],
    sendBack: 'أعدها',
    oneSentence: 'جملة واحدة مطلوبة.',
    why: 'ما السبب؟',
    whyText: (person) => `سيصل السبب إلى ${first(person)}، وتُغلق المطالبة نهائياً.`,
    rejectClaim: 'ارفض المطالبة',

    approved: 'تم الاعتماد',
    approvedNext: (person) => `تم الاعتماد. التالي: ${full(person)}`,
    sentBack: (person) => `أُعيدت إلى ${full(person)}`,
    rejected: 'تم الرفض',
    nowFinance: (above) => `انتقلت إلى المالية لأنها تتجاوز ${f.money(above)}.`,
    own: 'هذه مطالبتك أنت، ويقرر فيها شخص آخر.',
    shared:
      'هذه المطالبة من الشركة المشتركة، يمكنك الاطلاع عليها دون القرار فيها. تظهر نقطة وردية بجانب أفراد فريقك.',
  },

  cards: {
    title: 'البطاقات',
    own: 'بطاقة الشركة',
    segments: { open: 'للمتابعة', matched: 'مرتبطة', private: 'شخصية' },
    spent: (spent, limit) => `${f.money(spent)} من ${f.money(limit)} هذا الشهر`,
    allCards: 'كل البطاقات',
    foundThemselves: countedArabic({
      zero: 'لم ترتبط أي عملية تلقائياً',
      one: 'عملية واحدة ارتبطت بإيصالها تلقائياً',
      two: 'عمليتان ارتبطتا بإيصاليهما تلقائياً',
      few: '# عمليات ارتبطت بإيصالاتها تلقائياً',
      many: '# عملية ارتبطت بإيصالاتها تلقائياً',
      other: '# عملية ارتبطت بإيصالاتها تلقائياً',
    }),
    suggestions: 'اقتراحات',
    fits: (score) => `تطابق ${f.percent(score)}`,
    pin: 'اربطهما',
    notThis: 'ليس هذا',
    pinned: 'تم الربط',
    refused: 'لن يُقترح مجدداً',
    takeApart: 'افصلهما',
    takenApart: 'تم الفصل',
    byItself: 'ارتبطت تلقائياً',
    byPerson: 'رُبطت يدوياً',
    noReceipt: 'بلا إيصال بعد',
    addReceipt: 'أضف إيصالاً',
    otherReceipt: 'اختر إيصالاً آخر',
    candidates: 'إيصالات قد تناسبها',
    noCandidates: 'لا إيصال مناسباً. أضف واحداً، أو سجّلها كإنفاق شخصي.',
    foreign: (billed, fee) =>
      fee.amount > 0 ? `${f.money(billed)} مع رسوم ${f.money(fee)}` : f.money(billed),
    wasPrivate: 'كانت شخصية',
    privateText: (sum, shop) =>
      `هل تسجّل ${f.money(sum)} لدى ${f.safe(shop)} كإنفاق شخصي؟ سيُخصم المبلغ من دفعتك القادمة.`,
    note: 'ملاحظة',
    markedPrivate: 'سُجّلت كإنفاق شخصي',
    notPrivate: 'لم تكن شخصية',
    keptBack: 'خُصمت من دفعة',
    toKeepBack: 'لم تُخصم بعد',
    repayments: 'الإنفاق الشخصي',
    owed: (sum) => `${f.money(sum)} لم تُسدّد بعد`,
    transferred: 'تم السداد',
    waive: 'أعفِ منها',
    waiveWhy: 'لماذا تعفي الشركة منها؟',
    settled: 'تمت التسوية',
    payments: 'عمليات البطاقات',
    receipts: 'إيصالات بلا عملية',
    everybody: 'الجميع',
    allMonths: 'كل الأشهر',
    search: 'متجر أو ملاحظة',
    empty: 'لكل عملية بالبطاقة إيصالها.',
    noneMatched: 'لا عمليات مرتبطة بعد.',
    nonePrivate: 'لا إنفاق شخصياً.',
    noCard: 'ليست لديك بطاقة شركة.',
  },

  budgets: {
    title: 'الميزانيات',
    together: 'الإجمالي',
    of: (used, budget) => `${f.money(used)} من ${f.money(budget)}`,
    expected: (likely, low, high) =>
      `نتوقع ${f.roughly(likely)} في نهاية الشهر، بين ${bare(low)} و${bare(high)}.`,
    tested: (inside, tested) =>
      tested === 0
        ? 'لا يكفي ما مضى للتحقق من هذا النطاق.'
        : `خلال آخر ${countedArabic({
            zero: 'أشهر',
            one: 'شهر',
            two: 'شهرين',
            few: '# أشهر',
            many: '# شهراً',
            other: '# شهر',
          })(tested)} صدق النطاق ${countedArabic({
            zero: 'ولا مرة',
            one: 'مرة واحدة',
            two: 'مرتين',
            few: '# مرات',
            many: '# مرة',
            other: '# مرة',
          })(inside)}.`,
    left: (sum) =>
      sum.amount < 0
        ? `تجاوز بـ ${f.roughly({ ...sum, amount: -sum.amount })}`
        : `المتبقي ${f.roughly(sum)}`,
    outlook: (outlook, budget, left, likely) => {
      if (outlook === 'tight') return 'قد يتجاوز الحد قبل نهاية الشهر.';
      if (outlook !== 'over') return null;
      if (left && left.amount < 0) return 'تم تجاوز الحد.';
      return budget && likely && likely.amount > budget.amount
        ? `يُتوقع أن يتجاوز الحد بـ ${f.roughly({ ...likely, amount: likely.amount - budget.amount })}.`
        : 'يُتوقع أن يتجاوز الحد.';
    },
    spent: 'أُنفق',
    submitted: 'مُقدَّم',
    free: 'المتبقي',
    expectedShort: 'المتوقع',
    limit: 'الميزانية',
    meterAloud: (name, spent, budget, submitted, left) =>
      `${name}: أُنفق ${bare(spent)} من ${bare(budget)} درهم، ومُقدَّم ${bare(submitted)}، ${
        left.amount < 0
          ? `والتجاوز ${bare({ ...left, amount: -left.amount })}`
          : `والمتبقي ${bare(left)}`
      }`,
    dayByDay: 'يوماً بيوم',
    byCategory: 'حسب الفئة',
    twelveMonths: 'آخر اثني عشر شهراً',
    largest: 'أكبر المصاريف',
    day: 'اليوم',
    month: 'الشهر',
    category: 'الفئة',
    withoutCategory: 'بلا فئة',
    change: 'عدّل الميزانية',
    set: 'حدّد ميزانية',
    amountFor: (month) => `ميزانية ${f.month(month)}`,
    andAfter: 'وللأشهر التالية أيضاً',
    saved: 'حُفظت الميزانية',
    none: (month) => `لا ميزانية محددة لشهر ${f.monthName(month)}، ويُحسب الإنفاق مع ذلك.`,
    willEnd: (department, over) =>
      over.amount > 0
        ? `يُتوقع أن يتجاوز قسم ${f.safe(department)} ميزانيته بـ ${f.roughly(over)}`
        : `قسم ${f.safe(department)} ضمن ميزانيته`,
  },

  vat: {
    title: 'الضريبة القابلة للاسترداد',
    running: 'هذا الربع لم ينتهِ بعد.',
    reclaimed: 'قابلة للاسترداد',
    blocked: 'غير قابلة (قانوناً)',
    missing: 'المستند ناقص',
    toDecide: 'بانتظار القرار',
    can: 'قابلة للاسترداد',
    cannot: 'غير قابلة',
    why: 'ما السبب؟',
    oneSentence: 'جملة واحدة مطلوبة.',
    decided: 'سُجّل القرار',
    takeBack: 'تراجع عن القرار',
    decidedBy: (person, moment) => `القرار من ${full(person)}، ${f.when(moment)}.`,
    search: 'متجر أو رقم ضريبي أو رقم فاتورة',
    all: 'الكل',
    table: {
      date: 'التاريخ',
      shop: 'المتجر',
      trn: 'الرقم الضريبي',
      invoice: 'رقم الفاتورة',
      net: 'الصافي',
      vat: 'الضريبة',
      status: 'الحالة',
      proof: 'المستند',
    },
    trn: (trn) => (trn ? `الرقم الضريبي ${trn}` : 'بلا رقم ضريبي'),
    whyTitle: 'السبب',
    missingTitle: 'ما ينقص',
    whatToDo: 'ما العمل',
    askFor: (person) => `اطلب فاتورة ضريبية من ${first(person)}`,
    askText: (shop) =>
      `هل يمكنك الحصول على فاتورة ضريبية من ${f.safe(shop)}؟ من دونها لا يمكن استرداد الضريبة.`,
    askedFor: 'كُتب التعليق في المطالبة',
    byCategory: 'حسب الفئة',
    lost: 'غير مستردة',
    foot: 'حُسبت وفق فهمنا للقانون، ولم يراجعها مستشار ضريبي.',
    judgement: 'لم يُراجع',
    empty: 'لا مصاريف في هذا الربع بعد.',
    download: `تنزيل ملف ${f.safe('CSV')}`,
    shared: 'هذا البند من الشركة المشتركة، فلا يمكنك القرار فيه.',
  },

  payments: {
    title: 'الدفعات',
    ready: 'جاهزة للدفع',
    readyLine: (count, people) => `${claims(count)} ${forPeople(people)}`,
    make: 'أنشئ دفعة',
    which: 'أي المطالبات؟',
    create: 'أنشئ',
    created: 'أُنشئت الدفعة',
    soFar: 'الدفعات السابقة',
    empty: 'لا شيء للدفع. ستنتظر المطالبات المعتمدة هنا.',
    noneYet: 'لم تُدفع أي دفعة بعد.',
    noIban: (person) => `لا حساب بنكياً مسجّلاً باسم ${first(person)}، وليس ضمن هذه الدفعة.`,
    ownClaim: 'مطالباتك أنت يدفعها شخص آخر.',
    shared: 'من الشركة المشتركة: للاطلاع فقط، ولا يمكنك الدفع لهم.',
    leftOut: countedArabic({
      zero: 'كل المطالبات ما زالت معتمدة.',
      one: 'مطالبة واحدة لم تعد معتمدة، فاستُبعدت.',
      two: 'مطالبتان لم تعودا معتمدتين، فاستُبعدتا.',
      few: '# مطالبات لم تعد معتمدة، فاستُبعدت.',
      many: '# مطالبة لم تعد معتمدة، فاستُبعدت.',
      other: '# مطالبة لم تعد معتمدة، فاستُبعدت.',
    }),
  },

  payment: {
    title: 'دفعة',
    madeBy: (person, moment) => `أُنشئت بواسطة ${full(person)}، ${f.when(moment)}`,
    iban: (last4) => `${f.safe(`IBAN … ${last4}`)}`,
    keptBack: 'مخصوم مقابل إنفاق شخصي',
    total: 'الإجمالي',
    bankFile: 'نزّل ملف البنك',
    markPaid: 'سجّلها كمدفوعة',
    markPaidText: (people, day) =>
      `${countedArabic({
        zero: 'لن يرى أحد',
        one: 'سيرى شخص واحد',
        two: 'سيرى شخصان',
        few: 'سيرى # أشخاص',
        many: 'سيرى # شخصاً',
        other: 'سيرى # شخص',
      })(people)} عبارة «دُفعت في ${f.day(day)}». لا يمكن التراجع عن ذلك.`,
    paidOn: 'يوم الدفع',
    cancel: 'ألغِ هذه الدفعة',
    cancelText: 'تعود مطالباتها إلى الجاهزة للدفع.',
    cancelWhy: 'ما السبب؟',
    keep: 'أبقِها',
    cancelled: 'أُلغيت الدفعة',
    paid: 'سُجّلت كمدفوعة',
    table: { person: 'الشخص', account: 'الحساب', claims: 'المطالبات', amount: 'المبلغ' },
  },

  rules: {
    title: 'القواعد',
    readOnly: 'هذا ما يتحقق منه مصروف قبل الإرسال.',
    shared: 'تغيّر القواعد لأفراد فريقك فقط، وتبقى قواعد بقية الشركة كما هي.',
    limits: 'الحدود',
    limitFor: (category, per) =>
      `${category}، ${{ expense: 'للمصروف الواحد', person: 'للشخص', night: 'لليلة', day: 'لليوم' }[per]}`,
    everybodyElse: 'بقية الدرجات',
    noLimit: 'بلا حد',
    others: 'القواعد الأخرى',
    does: { stop: 'تمنع', warn: 'تنبّه', inform: 'تُعلم' },
    whatItDoes: 'ما تفعله القاعدة',
    active: 'القاعدة مفعّلة',
    off: 'متوقفة',
    sentence: (code, settings, names = []) => {
      switch (code) {
        case 'over_limit':
          return ['لكل فئة حدّ لكل درجة وظيفية.'];
        case 'receipt_missing':
          return [
            'ما يتجاوز ',
            { value: settings.above ? f.money(settings.above) : '…' },
            ' يحتاج إلى إيصال.',
          ];
        case 'category_blocked':
          return ['الشركة لا تدفع: ', { value: f.list(names) || 'لا شيء بعد' }, '.'];
        case 'closed_day': {
          const closed = [
            settings.weekend ? 'نهاية الأسبوع' : '',
            settings.holidays ? 'العطل الرسمية' : '',
          ].filter(Boolean);
          return [
            'يُشار إلى الإنفاق في ',
            { value: f.list(closed) || 'لا يوم' },
            ...(names.length ? ['، ما عدا: ', { value: f.list(names) }] : []),
            '.',
          ];
        }
        case 'too_old':
          return ['عمر الإيصال لا يتجاوز ', { value: days(settings.days ?? 0) }, '.'];
        case 'duplicate_receipt':
          return ['لا يُقبل الإيصال نفسه مرتين خلال ', { value: days(settings.days ?? 0) }, '.'];
        case 'paid_by_card':
          return [
            'ما دفعته بطاقة الشركة قبل الإيصال أو بعده بـ ',
            { value: days(settings.days ?? 0) },
            ' لا يُرد مرة أخرى.',
          ];
        case 'split_purchase':
          return [
            'إيصالات المتجر الواحد خلال ',
            { value: days(settings.days ?? 0) },
            ' تُحسب معاً أمام الحد.',
          ];
        case 'unusual_amount':
          return [
            'يُشار إلى المبلغ الأعلى بكثير من المعتاد بعد ',
            {
              value: countedArabic({
                zero: 'أي عملية',
                one: 'عملية سابقة واحدة',
                two: 'عمليتين سابقتين',
                few: '# عمليات سابقة',
                many: '# عملية سابقة',
                other: '# عملية سابقة',
              })(settings.minCount ?? 0),
            },
            ' للمقارنة.',
          ];
      }
    },
    fields: {
      above: 'ابتداءً من أي مبلغ؟',
      days: 'كم يوماً؟',
      categories: 'أي الفئات؟',
      weekend: 'نهاية الأسبوع',
      holidays: 'العطل الرسمية',
      strictness: 'كم يزيد على المعتاد؟',
      strictnessHint: '2 ينبّه مبكراً، و10 للحالات الشاذة فقط.',
      minCount: 'كم عملية سابقة؟',
      limit: 'الحد',
      per: 'يُحسب',
    },
    addGrade: 'حدّ آخر لدرجة وظيفية',
    removeGrade: 'بلا حدّ خاص بها',
    appliesNow: 'تسري من الآن، حتى على المطالبات التي تنتظر القرار.',
    saved: 'تم الحفظ',
    changedBy: (person, moment, mine) =>
      `${mine ? 'عُدّلت بواسطتك' : person ? `عُدّلت بواسطة ${full(person)}` : 'عُدّلت تلقائياً'}، ${f.when(moment)}`,
    neverChanged: 'لم تُعدّل',
    example: 'ما يقرؤه الموظف',
    daysOff: 'أيام العطل',
    weekend: 'كل سبت وأحد',
    holidaysOf: (year) => `العطل الرسمية ${year}`,
    tooSmall: 'لا يقل الحد عن 1.00 درهم.',
  },

  people: {
    title: 'الموظفون',
    search: 'اسم أو بريد أو منصب',
    allDepartments: 'كل الأقسام',
    allRoles: 'كل الأدوار',
    switchedOff: 'موقوف',
    reportsTo: (person) => `يتبع ${full(person)}`,
    reportsToNobody: 'لا يتبع أحداً',
    position: (grade, department) =>
      `${{ associate: 'مساعد', consultant: 'مستشار', principal: 'مستشار أول', partner: 'شريك' }[grade]}، ${department}`,
    fields: {
      nameEnglish: 'الاسم بالإنجليزية',
      nameArabic: 'الاسم بالعربية',
      email: 'البريد الإلكتروني',
      jobEnglish: 'المنصب بالإنجليزية',
      jobArabic: 'المنصب بالعربية',
      role: 'الدور',
      grade: 'الدرجة الوظيفية',
      department: 'القسم',
      manager: 'المدير',
      nobody: 'لا أحد',
      iban: 'رقم الحساب الدولي',
      ibanHint: (last4) =>
        last4 ? `يبقى الحساب المنتهي بـ ${last4} إن تركته فارغاً.` : `${f.safe('AE')} يليه 21 رقماً.`,
      active: 'يُسمح له بالدخول',
    },
    table: {
      name: 'الاسم',
      department: 'القسم',
      grade: 'الدرجة',
      role: 'الدور',
      manager: 'المدير',
    },
    new: 'موظف جديد',
    create: 'أنشئ',
    created: (person) => `يمكن الآن الدخول باسم ${full(person)}.`,
    firstPassword: 'كلمة المرور الأولى',
    firstPasswordText: 'تظهر مرة واحدة فقط. سلّمها باليد.',
    copy: 'انسخ',
    copied: 'تم النسخ',
    whoTakesOver: (people, person) =>
      `${countedArabic({
        zero: 'لا أحد يتبع',
        one: 'شخص واحد يتبع',
        two: 'شخصان يتبعان',
        few: '# أشخاص يتبعون',
        many: '# شخصاً يتبعون',
        other: '# شخص يتبعون',
      })(people)} ${first(person)}. من يحل محله؟`,
    ownManager: 'لا يمكن لأحد أن يكون مدير نفسه.',
    shared: 'موظفو الشركة المشتركة للاطلاع فقط.',
    empty: 'لا أحد يطابق هذا البحث.',
  },

  activity: {
    title: 'السجل',
    filter: {
      all: 'الكل',
      claims: 'المطالبات',
      cards: 'البطاقات',
      money: 'المال',
      settings: 'القواعد والموظفون',
    },
    everybody: 'الجميع',
    empty: 'لم يحدث شيء بعد.',
  },

  keys: {
    title: 'لوحة المفاتيح',
    everywhere: 'في كل مكان',
    newReceipt: 'أضف إيصالاً',
    search: 'بحث',
    goTo: (page) => `انتقل إلى ${page}`,
    help: 'أظهر هذه القائمة',
    close: 'أغلق المفتوح',
    approvals: 'الاعتمادات',
    next: 'التالي',
    previous: 'السابق',
    approve: 'اعتمد',
    ask: 'اطلب تعديلاً',
    reject: 'ارفض',
    enlarge: 'الصورة كبيرة',
    cards: 'البطاقات',
    move: 'تنقّل',
    pin: 'اربطهما',
    refuse: 'ليس هذا',
    space: 'المسافة',
  },
};
