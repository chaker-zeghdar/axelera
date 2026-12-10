/**
 * Sample AI ad copy shown in the "Done for you" demo and the How-it-works card.
 * These are short illustrative examples, not real customer output.
 */

export type AdLanguage = "darija" | "arabic" | "french";

export interface AdSample {
  language: AdLanguage;
  /** Tab label. */
  label: string;
  /** BCP-47 tag for the copy, so screen readers and fonts pick the right language. */
  lang: string;
  dir: "ltr" | "rtl";
  text: string;
  suggestedPrice: string;
  targetWilayas: string;
}

// TODO: review by a native Algerian speaker (Darija and Arabic wording, tone, spelling).
export const adSamples: AdSample[] = [
  {
    language: "darija",
    label: "Darija",
    lang: "ar-DZ",
    dir: "rtl",
    text: "خلاط محمول يتشارجا بالـ USB 🔋 دير العصير تاعك في الخدمة ولا في الطريق. الخلاص عند الاستلام 📦 كوموندي دركا!",
    suggestedPrice: "3 900 DA",
    targetWilayas: "Sétif · Constantine · Batna",
  },
  // TODO: review by a native Algerian speaker.
  {
    language: "arabic",
    label: "العربية",
    lang: "ar",
    dir: "rtl",
    text: "خلاط محمول قابل للشحن عبر USB 🔋 حضّر عصيرك الطازج أينما كنت. الدفع عند الاستلام 📦 اطلب الآن!",
    suggestedPrice: "3 900 DA",
    targetWilayas: "Sétif · Constantine · Batna",
  },
  // TODO: review by a native Algerian speaker.
  {
    language: "french",
    label: "Français",
    lang: "fr",
    dir: "ltr",
    text: "Blender portable rechargeable USB 🔋 Vos jus frais, au travail comme en route. Paiement à la livraison 📦 Commandez maintenant !",
    suggestedPrice: "3 900 DA",
    targetWilayas: "Sétif · Constantine · Batna",
  },
];
