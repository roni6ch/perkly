// Hebrew text for the fictional sample records, applied at display time by id,
// so switching language never rewrites saved data.
import type { Listing } from '../types';
import type { Lang } from '../lib/i18n';

const BRANDS: Record<string, string> = {
  'Cafe Cafe': 'קפה קפה',
  'Zara': 'זארה',
  'Fox': 'פוקס',
  'Golda': 'גולדה',
  'Terminal X': 'טרמינל X',
  'KSP': 'KSP',
  'Steimatzky': 'סטימצקי',
  'Aroma': 'ארומה',
  'Golf Home': 'גולף הום',
  'Shilav': 'שילב',
  'Castro': 'קסטרו',
  'Renuar': 'רנואר',
};

const LISTINGS: Record<string, [seller: string, terms: string]> = {
  'sample-1': ['נועה ל׳', 'לישיבה או לטייק-אווי. כדאי לשאול בסניף לפני שמזמינים.'],
  'sample-2': ['דניאל כ׳', 'זיכוי מהחזרה. הקבלה המקורית עדיין אצלי.'],
  'sample-3': ['מאיה ר׳', 'כרטיס מתנה דיגיטלי שקיבלתי מהעבודה לחג.'],
  'sample-4': ['איתי ש׳', 'שובר לגלידה. כדאי לברר איתי באילו סניפים הוא מתקבל.'],
  'sample-5': ['שירה ב׳', 'זיכוי לאתר, קוד אחד להזמנה.'],
  'sample-6': ['עומר ט׳', 'כרטיס מתנה שלא נוצל. אפשר להראות את היתרה לפני התשלום.'],
  'sample-7': ['תמר ג׳', 'מתנה ליום הולדת שלא אשתמש בה.'],
  'sample-8': ['יונתן א׳', 'כרטיסייה שנשארו בה עשרה משקאות.'],
  'sample-9': ['רותם ד׳', 'הזיכוי רשום על שמי, אז קודם אתקשר לחנות להעביר אותו.'],
  'sample-10': ['ליאור מ׳', 'קופון למוצרי תינוקות. להזמנה אחת, יתרה שלא נוצלה אובדת.'],
  'sample-11': ['גל פ׳', 'שובר נייר, אפשר להיפגש בתל אביב.'],
  'sample-12': ['עדי כ׳', 'כרטיס מתנה מיום הולדת.'],
};

export function localizeListing(l: Listing, lang: Lang): Listing {
  const he = LISTINGS[l.id];
  if (lang !== 'he' || l.source !== 'sample' || !he) return l;
  return { ...l, brand: BRANDS[l.brand] ?? l.brand, terms: he[1], seller: { ...l.seller, name: he[0] } };
}

const HE_TO_EN: Record<string, string> = Object.fromEntries(Object.entries(BRANDS).map(([en, he]) => [he, en]));

/** The English name of a sample brand shown in Hebrew; other names pass through. */
export const englishBrand = (name: string) => HE_TO_EN[name.trim()] ?? name;
