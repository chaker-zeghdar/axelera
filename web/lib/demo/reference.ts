/**
 * Reference data, mirroring the seed in supabase/migrations/0001_init.sql (same ids,
 * because the identity columns number the rows in insert order).
 *
 * Only difference: the migration leaves example delivery fees NULL (TODO for the team).
 * The demo fills them with ILLUSTRATIVE fees so the profit calculator has something to
 * pre-fill. They are not real carrier prices.
 */
import type { AppSetting, Category, Wilaya } from "@/lib/types";

function w(
  id: number,
  code: number | null,
  name_fr: string,
  name_ar: string,
  example_delivery_fee_da: number | null,
  example_stopdesk_fee_da: number | null,
  is_new_2026 = false,
): Wilaya {
  return {
    id,
    code,
    name_fr,
    name_ar,
    example_delivery_fee_da,
    example_stopdesk_fee_da,
    is_new_2026,
  };
}

export const demoWilayas: Wilaya[] = [
  w(1, 1, "Adrar", "أدرار", 900, 600),
  w(2, 2, "Chlef", "الشلف", 600, 400),
  w(3, 3, "Laghouat", "الأغواط", 600, 400),
  w(4, 4, "Oum El Bouaghi", "أم البواقي", 600, 400),
  w(5, 5, "Batna", "باتنة", 600, 400),
  w(6, 6, "Béjaïa", "بجاية", 600, 400),
  w(7, 7, "Biskra", "بسكرة", 600, 400),
  w(8, 8, "Béchar", "بشار", 900, 600),
  w(9, 9, "Blida", "البليدة", 500, 350),
  w(10, 10, "Bouira", "البويرة", 600, 400),
  w(11, 11, "Tamanrasset", "تمنراست", 1200, 800),
  w(12, 12, "Tébessa", "تبسة", 600, 400),
  w(13, 13, "Tlemcen", "تلمسان", 600, 400),
  w(14, 14, "Tiaret", "تيارت", 600, 400),
  w(15, 15, "Tizi Ouzou", "تيزي وزو", 600, 400),
  w(16, 16, "Alger", "الجزائر", 400, 250),
  w(17, 17, "Djelfa", "الجلفة", 600, 400),
  w(18, 18, "Jijel", "جيجل", 600, 400),
  w(19, 19, "Sétif", "سطيف", 600, 400),
  w(20, 20, "Saïda", "سعيدة", 600, 400),
  w(21, 21, "Skikda", "سكيكدة", 600, 400),
  w(22, 22, "Sidi Bel Abbès", "سيدي بلعباس", 600, 400),
  w(23, 23, "Annaba", "عنابة", 600, 400),
  w(24, 24, "Guelma", "قالمة", 600, 400),
  w(25, 25, "Constantine", "قسنطينة", 600, 400),
  w(26, 26, "Médéa", "المدية", 600, 400),
  w(27, 27, "Mostaganem", "مستغانم", 600, 400),
  w(28, 28, "M'Sila", "المسيلة", 600, 400),
  w(29, 29, "Mascara", "معسكر", 600, 400),
  w(30, 30, "Ouargla", "ورقلة", 900, 600),
  w(31, 31, "Oran", "وهران", 600, 400),
  w(32, 32, "El Bayadh", "البيض", 600, 400),
  w(33, 33, "Illizi", "إليزي", 1200, 800),
  w(34, 34, "Bordj Bou Arréridj", "برج بوعريريج", 600, 400),
  w(35, 35, "Boumerdès", "بومرداس", 500, 350),
  w(36, 36, "El Tarf", "الطارف", 600, 400),
  w(37, 37, "Tindouf", "تندوف", 1200, 800),
  w(38, 38, "Tissemsilt", "تيسمسيلت", 600, 400),
  w(39, 39, "El Oued", "الوادي", 900, 600),
  w(40, 40, "Khenchela", "خنشلة", 600, 400),
  w(41, 41, "Souk Ahras", "سوق أهراس", 600, 400),
  w(42, 42, "Tipaza", "تيبازة", 500, 350),
  w(43, 43, "Mila", "ميلة", 600, 400),
  w(44, 44, "Aïn Defla", "عين الدفلى", 600, 400),
  w(45, 45, "Naâma", "النعامة", 600, 400),
  w(46, 46, "Aïn Témouchent", "عين تموشنت", 600, 400),
  w(47, 47, "Ghardaïa", "غرداية", 900, 600),
  w(48, 48, "Relizane", "غليزان", 600, 400),
  w(49, 49, "Timimoun", "تيميمون", 900, 600),
  w(50, 50, "Bordj Badji Mokhtar", "برج باجي مختار", 1200, 800),
  w(51, 51, "Ouled Djellal", "أولاد جلال", 600, 400),
  w(52, 52, "Béni Abbès", "بني عباس", 900, 600),
  w(53, 53, "In Salah", "عين صالح", 900, 600),
  w(54, 54, "In Guezzam", "عين قزام", 1200, 800),
  w(55, 55, "Touggourt", "تقرت", 900, 600),
  w(56, 56, "Djanet", "جانت", 1200, 800),
  w(57, 57, "El M'Ghair", "المغير", 900, 600),
  w(58, 58, "El Meniaa", "المنيعة", 900, 600),
  w(59, null, "Aflou", "أفلو", null, null, true),
  w(60, null, "Barika", "بريكة", null, null, true),
  w(61, null, "El Kantara", "القنطرة", null, null, true),
  w(62, null, "Bir El Ater", "بئر العاتر", null, null, true),
  w(63, null, "El Aricha", "العريشة", null, null, true),
  w(64, null, "Ksar Chellala", "قصر الشلالة", null, null, true),
  w(65, null, "Aïn Oussara", "عين وسارة", null, null, true),
  w(66, null, "Messaad", "مسعد", null, null, true),
  w(67, null, "Ksar El Boukhari", "قصر البخاري", null, null, true),
  w(68, null, "Bou Saâda", "بوسعادة", null, null, true),
  w(69, null, "El Abiodh Sidi Cheikh", "الأبيض سيدي الشيخ", null, null, true),
];

export const demoCategories: Category[] = [
  {
    id: 1,
    slug: "home-kitchen",
    name_en: "Home & kitchen",
    name_fr: "Maison & cuisine",
    name_ar: "المنزل والمطبخ",
  },
  {
    id: 2,
    slug: "beauty",
    name_en: "Beauty & care",
    name_fr: "Beauté & soins",
    name_ar: "التجميل والعناية",
  },
  {
    id: 3,
    slug: "fashion",
    name_en: "Fashion & accessories",
    name_fr: "Mode & accessoires",
    name_ar: "الموضة والإكسسوارات",
  },
  {
    id: 4,
    slug: "kids",
    name_en: "Kids & baby",
    name_fr: "Enfants & bébé",
    name_ar: "الأطفال والرضع",
  },
  {
    id: 5,
    slug: "electronics",
    name_en: "Electronics accessories",
    name_fr: "Accessoires électroniques",
    name_ar: "إكسسوارات إلكترونية",
  },
  {
    id: 6,
    slug: "sports",
    name_en: "Sports & outdoors",
    name_fr: "Sport & plein air",
    name_ar: "الرياضة والهواء الطلق",
  },
  {
    id: 7,
    slug: "auto",
    name_en: "Car accessories",
    name_fr: "Accessoires auto",
    name_ar: "إكسسوارات السيارات",
  },
  {
    id: 8,
    slug: "health",
    name_en: "Health & wellness",
    name_fr: "Santé & bien-être",
    name_ar: "الصحة والعافية",
  },
  { id: 9, slug: "other", name_en: "Other", name_fr: "Autre", name_ar: "أخرى" },
];

const SETTINGS_TIME = "2026-12-01T09:00:00.000Z";

/** Same keys and values as the migration. usd_to_dzd stays null until the team sets it. */
export const demoAppSettings: AppSetting[] = [
  {
    key: "usd_to_dzd",
    value: null,
    note: "TODO: set the rate the team decides to use for import cost estimates",
    updated_at: SETTINGS_TIME,
  },
  {
    key: "score_weights",
    value: { delivered: 0.35, demand: 0.25, margin: 0.25, competition: 0.15 },
    note: "Winning score v1 weights",
    updated_at: SETTINGS_TIME,
  },
  {
    key: "likely_match_threshold",
    value: 0.6,
    note: "Photo search: score shown as likely match",
    updated_at: SETTINGS_TIME,
  },
  {
    key: "min_sellers_for_stats",
    value: 1,
    note: "Demo value. Set to 3 in production (privacy)",
    updated_at: SETTINGS_TIME,
  },
  {
    key: "import_partner",
    value: {
      name: "Rabah Sourcing",
      whatsapp: "+213 500 00 00 00",
      website: "https://rabahsourcing.com/fr",
      placeholder: true,
    },
    note: "Same as migration 0006: pitch placeholder number",
    updated_at: SETTINGS_TIME,
  },
];

/** Wilayas the demo scores cover (ids = official codes for the first 58). */
export const DEMO_SCORE_WILAYAS = [16, 31, 19, 25, 9, 23] as const; // Alger, Oran, Sétif, Constantine, Blida, Annaba
