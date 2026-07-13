import type { MenuItem } from '@/context/RestaurantContext';

const NON_VEG_KEYWORDS = [
  'chicken', 'mutton', 'fish', 'prawn', 'prawns', 'egg', 'meat', 'crab', 'lamb', 'beef',
  'keema', 'kheema', 'gosht', 'murg', 'tangdi', 'seafood', 'pomfret', 'squid', '65',
  'roast', 'chops', 'tandoori', 'nuggets', 'popcorn',
];

export function guessFoodTypeFromName(name: string, category = ''): 'VEG' | 'NON_VEG' {
  const lc = `${name} ${category}`.toLowerCase();
  if (/\bnon[\s-]*veg\b/.test(lc)) return 'NON_VEG';
  if (/\bveg\b/.test(lc)) return 'VEG';
  return NON_VEG_KEYWORDS.some((k) => lc.includes(k)) ? 'NON_VEG' : 'VEG';
}

/** Resolve veg/non-veg: explicit flags first, then name-based guess for legacy rows. */
export function getFoodType(item: MenuItem): 'VEG' | 'NON_VEG' {
  if (item.foodType === 'NON_VEG' || item.diet === 'NON_VEG') return 'NON_VEG';
  const guessed = guessFoodTypeFromName(item.name, item.category);
  if (guessed === 'NON_VEG') return 'NON_VEG';
  return item.foodType ?? item.diet ?? 'VEG';
}
