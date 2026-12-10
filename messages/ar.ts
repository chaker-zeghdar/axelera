import type { Messages } from "./fr";

// TODO: native review — every Arabic string in this file needs a native Algerian speaker's review.
export const ar: Messages = {
  // TODO: native review
  meta: {
    title: "لوحة التحكم · AXELERA",
  },
  // TODO: native review
  common: {
    illustrative: "توضيحي",
    illustrativeHint: "بيانات للعرض، ليست نتائج حقيقية",
    retry: "أعد المحاولة",
    close: "إغلاق",
    cancel: "إلغاء",
    save: "حفظ",
    loading: "جارٍ التحميل…",
    seeAll: "عرض الكل",
    allAlgeria: "كل الجزائر",
    notEnoughData: "لا توجد بيانات توصيل كافية بعد",
    sampleSize: (orders, sellers) => `${orders} طلبية · ${sellers} بائع`,
    score: "النتيجة",
    delivered: "تم التوصيل",
    comingNext: "قريبًا هنا",
  },
  // TODO: native review
  demo: {
    banner: "وضع العرض: كل البيانات توضيحية.",
    reset: "إعادة ضبط بيانات العرض",
    resetDone: "تمت إعادة ضبط بيانات العرض.",
  },
  // TODO: native review
  nav: {
    label: "التنقل الرئيسي",
    overview: "نظرة عامة",
    search: "البحث بالصورة",
    products: "المنتجات الرابحة",
    results: "النتائج",
    watchlist: "المتابَعة",
    suppliers: "الموردون",
    settings: "الإعدادات",
    admin: "الإدارة",
    collapse: "تصغير القائمة",
    expand: "توسيع القائمة",
    openMenu: "فتح القائمة",
    skip: "انتقل إلى المحتوى",
  },
  // TODO: native review
  topbar: {
    searchLabel: "ابحث عن منتج",
    searchPlaceholder: "ابحث عن منتج…",
    searchEmpty: "لم يتم العثور على أي منتج.",
    searchHint: "اكتب حرفين على الأقل",
    openSearch: "فتح البحث",
    wilaya: "الولاية",
    wilayaHint: "تُطبَّق على النتائج في كل مكان",
  },
  // TODO: native review
  wilayaSelect: {
    placeholder: "اختر ولاية",
    filter: "تصفية الولايات",
    noMatch: "لا توجد ولاية مطابقة.",
    newBadge: "جديدة",
  },
  // TODO: native review
  alerts: {
    title: "التنبيهات",
    bell: (n) => (n > 0 ? `التنبيهات، ${n} غير مقروءة` : "التنبيهات"),
    empty: "لا توجد تنبيهات بعد.",
    markAll: "تحديد الكل كمقروء",
    markRead: "تحديد كمقروء",
    unread: "غير مقروء",
    newAlert: "تنبيه جديد",
    kinds: {
      saturation: "تشبّع",
      score_up: "النتيجة في ارتفاع",
      score_down: "النتيجة في انخفاض",
      trending: "رائج",
      system: "AXELERA",
    },
  },
  // TODO: native review
  spend: {
    title: "مصاريف الشهر",
    of: (spent, budget) => `${spent} من ${budget}`,
    limitReached: "تم بلوغ الحد الشهري",
    limitBody: "يُستأنف البحث والتوليد الشهر القادم، أو عندما يرفع المسؤول ميزانيتك.",
  },
  // TODO: native review
  profile: {
    plan: { beta: "تجريبي", free: "مجاني", pro: "احترافي", business: "أعمال" },
    admin: "مسؤول",
    signOut: "تسجيل الخروج",
  },
  language: {
    label: "اللغة", // TODO: native review
    names: { fr: "FR", ar: "عربي", en: "EN" },
    full: { fr: "Français", ar: "العربية", en: "English" },
  },
  // TODO: native review
  states: {
    errorTitle: "تعذّر تحميل هذا الجزء",
    errorBody: "تحقق من اتصالك ثم أعد المحاولة.",
  },
  // TODO: native review
  auth: {
    tagline: "Intelligence. Accelerated.",
    panelTitle: "اعثر على المنتجات التي تُسلَّم فعلاً، ولاية بولاية.",
    panelPoints: [
      "بحث بالصورة في فيديوهات TikTok وإعلانات Meta",
      "تقييم مبني على الطرود المُسلَّمة، لا على المشاهدات فقط",
      "الموردون والتكاليف والهامش في مكان واحد",
    ],
    backHome: "العودة إلى الموقع",
    email: "البريد الإلكتروني",
    emailPlaceholder: "you@example.com",
    password: "كلمة المرور",
    newPasswordLabel: "كلمة مرور جديدة",
    confirmPassword: "تأكيد كلمة المرور",
    passwordHint: (min) => `${min} أحرف على الأقل.`,
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    demoHint: "وضع العرض: لا توجد حسابات حقيقية. أي بريد وكلمة مرور يفتحان لوحة التحكم التجريبية.",
    demoMailHint: "وضع العرض: لا يتم إرسال أي بريد.",
    login: {
      title: "تسجيل الدخول",
      subtitle: "سعداء برؤيتك مجدداً.",
      submit: "دخول",
      pending: "جارٍ الدخول…",
      forgot: "نسيت كلمة المرور؟",
      noAccount: "ليس لديك حساب؟",
      signupLink: "أنشئ حساباً",
    },
    signup: {
      title: "إنشاء حساب",
      subtitle: "مجاني خلال المرحلة التجريبية. دقيقتان للبدء.",
      submit: "إنشاء حسابي",
      pending: "جارٍ الإنشاء…",
      haveAccount: "لديك حساب؟",
      loginLink: "تسجيل الدخول",
      checkTitle: "تفقّد بريدك",
      checkBody: (email) => `أرسلنا رابط تأكيد إلى ${email}. افتحه لتفعيل حسابك.`,
    },
    reset: {
      title: "نسيت كلمة المرور",
      subtitle: "أدخل بريدك وسنرسل لك رابطاً لاختيار كلمة جديدة.",
      submit: "إرسال الرابط",
      pending: "جارٍ الإرسال…",
      sentTitle: "تم إرسال الرابط",
      sentBody: (email) =>
        `إذا كان هناك حساب باسم ${email}، فالرابط في طريقه إليك. ينتهي خلال ساعة.`,
      backToLogin: "العودة إلى تسجيل الدخول",
    },
    newPassword: {
      title: "كلمة مرور جديدة",
      subtitle: "اختر كلمة مرور لا تستعملها في مكان آخر.",
      submit: "حفظ كلمة المرور",
      pending: "جارٍ الحفظ…",
      done: "تم تغيير كلمة المرور.",
    },
    linkError: "انتهت صلاحية هذا الرابط أو استُعمل من قبل. اطلب رابطاً جديداً.",
    validation: {
      required: "هذا الحقل مطلوب.",
      email: "أدخل بريداً إلكترونياً صحيحاً.",
      passwordMin: (min) => `يجب أن تتكون كلمة المرور من ${min} أحرف على الأقل.`,
      passwordMatch: "كلمتا المرور غير متطابقتين.",
    },
    errors: {
      invalid_credentials: "البريد أو كلمة المرور غير صحيحة.",
      email_not_confirmed: "أكّد بريدك أولاً: الرابط في صندوق الوارد.",
      user_already_exists: "هذا البريد مستعمل في حساب آخر. سجّل الدخول.",
      weak_password: "كلمة المرور ضعيفة. اختر كلمة أطول.",
      same_password: "اختر كلمة مرور مختلفة عن القديمة.",
      rate_limited: "محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.",
      invalid_email: "هذا البريد غير مقبول.",
      signup_disabled: "التسجيل مغلق حالياً.",
      session_missing: "انتهت صلاحية الرابط. اطلب رابطاً جديداً.",
      network: "لا يوجد اتصال. تحقق من الشبكة ثم أعد المحاولة.",
      unknown: "حدث خطأ. أعد المحاولة.",
    },
  },
  // TODO: native review
  onboarding: {
    title: "مرحباً بك في AXELERA",
    stepOf: (step, total) => `الخطوة ${step} من ${total}`,
    next: "متابعة",
    back: "رجوع",
    finish: "إنهاء",
    saving: "جارٍ الحفظ…",
    saved: "تم حفظ ملفك. مرحباً بك!",
    saveError: "تعذّر حفظ ملفك. أعد المحاولة.",
    name: {
      title: "ما اسمك؟",
      subtitle: "اسمك الأول يكفي. اختر أيضاً لغة لوحة التحكم.",
      label: "اسمك",
      placeholder: "مثلاً: أمين",
      language: "لغة لوحة التحكم",
      required: "أدخل اسمك.",
      tooLong: "80 حرفاً كحد أقصى.",
    },
    wilaya: {
      title: "ولايتك",
      subtitle: "حيث تبيع أكثر. تُحسب التقييمات لها افتراضياً.",
      label: "الولاية",
      filter: "ابحث: الاسم بالعربية أو الفرنسية أو الرقم",
      noMatch: "لا توجد ولاية مطابقة.",
      required: "اختر ولاية.",
      count: (n) => `${n} ولاية`,
    },
    categories: {
      title: "ماذا تبيع",
      subtitle: "اختر فئة أو أكثر. يمكنك تغييرها لاحقاً.",
      label: "الفئات",
      required: "اختر فئة واحدة على الأقل.",
      selected: (n) => `${n} مختارة`,
    },
  },
  // TODO: native review
  pages: {
    overview: {
      greeting: { morning: "صباح الخير", evening: "مساء الخير" },
      greetingName: (greeting, name) => `${greeting}، ${name}`,
      dataCheck: "أفضل المنتجات لولايتك",
      dataCheckBody: "مقروءة من طبقة البيانات (عرض). الشاشة الكاملة في المرحلة 5.",
    },
    placeholders: {
      search: "ضع صورة لتجد فيديوهات تيك توك وإعلانات ميتا التي تعرضها.",
      products: "كل المنتجات مرتبة حسب نتيجة الربح، لولايتك.",
      results: "سجّل الطرود المسلَّمة والمرتجعة لتصبح النتيجة أدق.",
      watchlist: "المنتجات التي تتابعها وتنبيهاتها.",
      suppliers: "تجار جملة محليون موثَّقون، والذين تضيفهم.",
      settings: "الملف الشخصي، اللغة، الولاية ومصاريف الشهر.",
      admin: "الفهرسة، مراجعة الموردين والتكاليف.",
    },
  },
};
