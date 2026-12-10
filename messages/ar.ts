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
