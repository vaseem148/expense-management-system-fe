import type { ClaimState, Role } from '../codes';
import type { shared as english } from '../en/shared';
import { formatsOf } from '../format';
import { countedArabic } from '../plural';

const f = formatsOf('ar');

export const shared: typeof english = {
  app: {
    name: 'مصروف',
    title: (page) => `${page} · مصروف`,
    welcomeTitle: 'مصروف: المصاريف والبطاقات والضريبة',
  },

  nav: {
    label: 'الصفحات الرئيسية',
    skip: 'انتقل إلى المحتوى',
    home: 'الرئيسية',
    capture: 'أضف إيصالاً',
    expenses: 'المصاريف',
    claims: 'المطالبات',
    approvals: 'الاعتمادات',
    cards: 'البطاقات',
    budgets: 'الميزانيات',
    vat: 'الضريبة',
    payments: 'الدفعات',
    rules: 'القواعد',
    people: 'الموظفون',
    activity: 'السجل',
    more: 'المزيد',
    settings: 'الإعدادات',
    about: 'عن هذه النسخة التجريبية',
    signIn: 'تسجيل الدخول',
    signOut: 'تسجيل الخروج',
    otherLanguage: 'English',
    dark: 'داكن',
    light: 'فاتح',
    account: 'حسابك',
    waiting: countedArabic({
      zero: 'لا شيء بانتظارك',
      one: 'أمر واحد بانتظارك',
      two: 'أمران بانتظارك',
      few: '# أمور بانتظارك',
      many: '# أمراً بانتظارك',
      other: '# أمر بانتظارك',
    }),
  },

  act: {
    tryAgain: 'حاول مجدداً',
    undo: 'تراجع',
    save: 'احفظ',
    cancel: 'إلغاء',
    close: 'إغلاق',
    back: 'رجوع',
    backToHome: 'العودة إلى الرئيسية',
    backTo: (page) => `العودة إلى ${page}`,
    showMore: 'عرض المزيد',
    showAll: 'عرض الكل',
    showOlder: 'عرض الأقدم',
    showLess: 'عرض أقل',
    clear: 'مسح',
    delete: 'احذف',
    keepIt: 'أبقِه',
    select: 'تحديد',
    done: 'تم',
    open: 'فتح',
    send: 'إرسال',
    search: 'بحث',
    filter: 'تصفية',
    next: 'التالي',
    previous: 'السابق',
    download: `تنزيل ملف ${f.safe('CSV')}`,
    showAsTable: 'عرض كجدول',
    showAsChart: 'عرض كرسم بياني',
    menu: 'إجراءات أخرى',
    change: (what) => `تغيير ${what}`,
  },

  count: {
    expenses: countedArabic({
      zero: 'لا مصاريف',
      one: 'مصروف واحد',
      two: 'مصروفان',
      few: '# مصاريف',
      many: '# مصروفاً',
      other: '# مصروف',
    }),
    claims: countedArabic({
      zero: 'لا مطالبات',
      one: 'مطالبة واحدة',
      two: 'مطالبتان',
      few: '# مطالبات',
      many: '# مطالبة',
      other: '# مطالبة',
    }),
    receipts: countedArabic({
      zero: 'لا إيصالات',
      one: 'إيصال واحد',
      two: 'إيصالان',
      few: '# إيصالات',
      many: '# إيصالاً',
      other: '# إيصال',
    }),
    cardPayments: countedArabic({
      zero: 'لا عمليات بالبطاقة',
      one: 'عملية واحدة بالبطاقة',
      two: 'عمليتان بالبطاقة',
      few: '# عمليات بالبطاقة',
      many: '# عملية بالبطاقة',
      other: '# عملية بالبطاقة',
    }),
    payments: countedArabic({
      zero: 'لا دفعات',
      one: 'دفعة واحدة',
      two: 'دفعتان',
      few: '# دفعات',
      many: '# دفعة',
      other: '# دفعة',
    }),
    people: countedArabic({
      zero: 'لا أحد',
      one: 'شخص واحد',
      two: 'شخصان',
      few: '# أشخاص',
      many: '# شخصاً',
      other: '# شخص',
    }),
    days: countedArabic({
      zero: 'أقل من يوم',
      one: 'يوم واحد',
      two: 'يومان',
      few: '# أيام',
      many: '# يوماً',
      other: '# يوم',
    }),
    nights: countedArabic({
      zero: 'بلا مبيت',
      one: 'ليلة واحدة',
      two: 'ليلتان',
      few: '# ليالٍ',
      many: '# ليلة',
      other: '# ليلة',
    }),
    items: countedArabic({
      zero: 'لا بنود',
      one: 'بند واحد',
      two: 'بندان',
      few: '# بنود',
      many: '# بنداً',
      other: '# بند',
    }),
    lines: countedArabic({
      zero: 'لا أسطر',
      one: 'سطر واحد',
      two: 'سطران',
      few: '# أسطر',
      many: '# سطراً',
      other: '# سطر',
    }),
    minutes: countedArabic({
      zero: 'أقل من دقيقة',
      one: 'دقيقة واحدة',
      two: 'دقيقتين',
      few: '# دقائق',
      many: '# دقيقة',
      other: '# دقيقة',
    }),
    seconds: countedArabic({
      zero: 'لحظات',
      one: 'ثانية واحدة',
      two: 'ثانيتين',
      few: '# ثوانٍ',
      many: '# ثانية',
      other: '# ثانية',
    }),
    results: countedArabic({
      zero: 'لا نتائج',
      one: 'نتيجة واحدة',
      two: 'نتيجتان',
      few: '# نتائج',
      many: '# نتيجة',
      other: '# نتيجة',
    }),
  },

  dates: {
    label: 'اليوم',
    today: 'اليوم',
    yesterday: 'أمس',
    placeholder: '24.12.2026',
    pick: 'اختر من الشهر',
    previousMonth: 'الشهر السابق',
    nextMonth: 'الشهر التالي',
    notADay: 'هذا ليس تاريخاً. اكتبه هكذا: 24.12.2026.',
  },

  field: {
    unsure: 'لسنا متأكدين، يُرجى التحقق',
    unsureAloud: 'غير مؤكد',
    optional: 'اختياري',
    currency: 'العملة',
    notAnAmount: 'هذا ليس مبلغاً. اكتبه هكذا: 1,240.50.',
    chooseOne: 'اختر',
    noChoice: 'لا نتائج لهذا البحث',
    notFound: 'غير موجود',
  },

  role: {
    employee: 'موظف',
    manager: 'مدير',
    finance: 'المالية',
    admin: 'مسؤول النظام',
  },
  grade: {
    associate: 'مساعد',
    consultant: 'مستشار',
    principal: 'مستشار أول',
    partner: 'شريك',
  },

  severity: {
    stop: 'يمنع الإرسال',
    warn: 'للتحقق',
    inform: 'للعلم',
  },

  claimState: (state, about = {}) => {
    const words: Record<ClaimState, string> = {
      draft: 'مسودة',
      submitted: about.person ? `لدى ${f.safe(f.firstName(about.person))}` : 'لدى المدير',
      finance_review: 'لدى المالية',
      changes_requested: 'مطلوب تعديل',
      approved: 'معتمدة',
      in_payment: 'في الطريق إليك',
      paid: about.paidOn ? `دُفعت في ${f.day(about.paidOn)}` : 'دُفعت',
      closed: 'مغلقة',
      rejected: 'مرفوضة',
    };
    return words[state];
  },

  paymentState: (state, paidOn) =>
    ({
      ready: 'مفتوحة',
      paid: paidOn ? `دُفعت في ${f.day(paidOn)}` : 'دُفعت',
      cancelled: 'ملغاة',
    })[state],

  cardState: {
    open: 'بلا إيصال بعد',
    matched: 'مرتبطة',
    private: 'شخصية',
  },

  repaymentState: {
    open: 'لم تُخصم بعد',
    deducted: 'خُصمت',
    transferred: 'سُدّدت',
    waived: 'أُعفيت',
  },

  vatStatus: {
    recoverable: 'قابلة للاسترداد',
    blocked: 'غير قابلة للاسترداد',
    evidence_missing: 'المستند ناقص',
    no_vat: 'بلا ضريبة',
    review: 'بانتظار القرار',
  },

  invoiceKind: {
    none: 'ليست فاتورة ضريبية',
    simplified: 'فاتورة ضريبية مبسطة',
    full: 'فاتورة ضريبية كاملة',
  },

  paidWith: {
    own_money: 'نقداً أو ببطاقتك',
    company_card: 'بطاقة الشركة',
  },
  companyCard: (last4) => `بطاقة الشركة ${last4}`,

  per: {
    expense: 'للمصروف الواحد',
    person: 'للشخص',
    night: 'لليلة',
    day: 'لليوم',
  },

  stamp: { approved: 'معتمد', paid: 'مدفوع', rejected: 'مرفوض' },

  page: {
    broken: 'تعذّر التحميل.',
    brokenHint: 'بقية الصفحة تعمل.',
    request: (id) => `رقم الطلب ${f.safe(id)}`,
    offline: 'لا توجد شبكة.',
    offlineSince: (moment) => `لا توجد شبكة. هذه البيانات من الساعة ${f.time(moment)}.`,
    needsNetwork: 'يتطلب شبكة',
    backOnline: 'عاد الاتصال',
    waking: 'الخادم المجاني يستيقظ الآن. قد يستغرق ذلك دقيقة، في المرة الأولى فقط.',
    loading: 'جارٍ التحميل',
    notAllowed: (roles) => {
      const words: Record<Role, string> = {
        employee: 'للموظفين',
        manager: 'للمديرين',
        finance: 'للمالية',
        admin: 'لمسؤولي النظام',
      };
      return `هذه الصفحة ${f.list(roles.map((one) => words[one]))}.`;
    },
    notFound: 'لم يعد هذا موجوداً، أو أنه ليس متاحاً لك.',
    notFoundTitle: 'لا شيء هنا',
    shared: 'أنت تطّلع على الشركة المشتركة. تظهر نقطة وردية بجانب أفراد فريقك.',
    ownPerson: 'من أفراد فريقك',
    sumOf: countedArabic({
      zero: 'لا مصاريف في المجموع',
      one: 'مجموع مصروف واحد',
      two: 'مجموع مصروفين',
      few: 'مجموع # مصاريف',
      many: 'مجموع # مصروفاً',
      other: 'مجموع # مصروف',
    }),
    nothingMatches: (search) => `لا نتائج لـ ${f.quote(search)}.`,
    yourVersion: 'نسختك',
    useNew: 'استخدم الجديدة',
    saved: 'تم الحفظ',
    totalAloud: 'الإجمالي',
  },
};
