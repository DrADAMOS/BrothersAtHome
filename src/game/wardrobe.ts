import type { Brother } from './levels';

export type HatId = 'none' | 'cap' | 'beanie' | 'crown' | 'chef' | 'wizard';
export type OutfitId = 'default' | 'emerald' | 'sunset' | 'sky' | 'midnight' | 'royal';

export interface HatDef {
  id: HatId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  swatch: string;
}

export interface OutfitDef {
  id: OutfitId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  shirtHex: string;
  trimHex: string;
  pantsHex: string;
}

export const HAT_CATALOG: HatDef[] = [
  {
    id: 'none',
    nameAr: 'بدون قبعة',
    nameEn: 'No Hat',
    descAr: 'المظهر الطبيعي',
    descEn: 'Classic hair look',
    cost: 0,
    swatch: '#e5e7eb',
  },
  {
    id: 'cap',
    nameAr: 'قبعة رياضية',
    nameEn: 'Sporty Cap',
    descAr: 'قبعة كاجوال أنيقة بحافة أمامية',
    descEn: 'Casual cap with front brim',
    cost: 20,
    swatch: '#0ea5e9',
  },
  {
    id: 'beanie',
    nameAr: 'قبعة شتوية دافئة',
    nameEn: 'Cozy Beanie',
    descAr: 'قبعة صوفية لطيفة مع كرة علوية',
    descEn: 'Soft knit beanie with pom-pom',
    cost: 22,
    swatch: '#f97316',
  },
  {
    id: 'crown',
    nameAr: 'التاج الذهبي',
    nameEn: 'Gold Crown',
    descAr: 'تاج ملكي لامع مرصع بالجواهر',
    descEn: 'Shiny royal crown with gems',
    cost: 30,
    swatch: '#fbbf24',
  },
  {
    id: 'chef',
    nameAr: 'قبعة الشيف',
    nameEn: 'Chef Hat',
    descAr: 'قبعة طباخ منتفخة بشريط أحمر',
    descEn: 'Puffy chef hat with red band',
    cost: 30,
    swatch: '#f8fafc',
  },
  {
    id: 'wizard',
    nameAr: 'قبعة الساحر',
    nameEn: 'Star Wizard Hat',
    descAr: 'قبعة عالية مزينة بالنجوم الذهبية',
    descEn: 'Tall starry wizard hat',
    cost: 38,
    swatch: '#7c3aed',
  },
];

export const OUTFIT_CATALOG: OutfitDef[] = [
  {
    id: 'default',
    nameAr: 'الزي الكلاسيكي',
    nameEn: 'Classic Outfit',
    descAr: 'لون الأخوين الأصلي',
    descEn: 'Signature brother colors',
    cost: 0,
    shirtHex: '#2563eb',
    trimHex: '#1e3a8a',
    pantsHex: '#334155',
  },
  {
    id: 'emerald',
    nameAr: 'زي المغامر الأخضر',
    nameEn: 'Emerald Explorer',
    descAr: 'سترة خضراء زاهية مع بنطال بيج',
    descEn: 'Bright emerald jacket & khaki pants',
    cost: 24,
    shirtHex: '#10b981',
    trimHex: '#047857',
    pantsHex: '#78716c',
  },
  {
    id: 'sunset',
    nameAr: 'زي الغروب الرياضي',
    nameEn: 'Sunset Sport',
    descAr: 'قميص برتقالي حيوي مع كحلي',
    descEn: 'Warm coral-orange sporty look',
    cost: 24,
    shirtHex: '#f97316',
    trimHex: '#c2410c',
    pantsHex: '#1e293b',
  },
  {
    id: 'sky',
    nameAr: 'زي القبطان السماوي',
    nameEn: 'Sky Captain',
    descAr: 'أزرق سماوي منعش مع تفاصيل بيضاء',
    descEn: 'Crisp sky-blue captain style',
    cost: 26,
    shirtHex: '#0ea5e9',
    trimHex: '#0369a1',
    pantsHex: '#334155',
  },
  {
    id: 'midnight',
    nameAr: 'سترة الليل المضيئة',
    nameEn: 'Starlight Hoodie',
    descAr: 'بنفسجي أنيق مع لمسة ذهبية',
    descEn: 'Deep indigo hoodie with dark trim',
    cost: 28,
    shirtHex: '#6366f1',
    trimHex: '#3730a3',
    pantsHex: '#0f172a',
  },
  {
    id: 'royal',
    nameAr: 'الزي الملكي الذهبي',
    nameEn: 'Royal Gold',
    descAr: 'عنابي فاخر بحواف ذهبية براقة',
    descEn: 'Plush crimson & gold royal suit',
    cost: 32,
    shirtHex: '#be123c',
    trimHex: '#eab308',
    pantsHex: '#1e1b4b',
  },
];

export function getOutfitColors(brother: Brother, outfitId: OutfitId) {
  if (outfitId === 'default') {
    return brother === 'zain'
      ? { shirtHex: '#2563eb', trimHex: '#1e3a8a', pantsHex: '#334155' }
      : { shirtHex: '#dc2626', trimHex: '#7f1d1d', pantsHex: '#9c7d57' };
  }
  const found = OUTFIT_CATALOG.find((o) => o.id === outfitId) ?? OUTFIT_CATALOG[0];
  return { shirtHex: found.shirtHex, trimHex: found.trimHex, pantsHex: found.pantsHex };
}

export function getHatDef(id: HatId): HatDef {
  return HAT_CATALOG.find((h) => h.id === id) ?? HAT_CATALOG[0];
}

export function getOutfitDef(id: OutfitId): OutfitDef {
  return OUTFIT_CATALOG.find((o) => o.id === id) ?? OUTFIT_CATALOG[0];
}
