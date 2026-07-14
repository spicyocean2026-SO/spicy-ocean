// Shared menu categories.
//
// Categories are otherwise derived from the categories present on existing menu
// items. This module guarantees the "Special Items" category is always
// available to select when adding an item, and shows up in the staff menu
// filters even before any item uses it.

export const SPECIAL_CATEGORY = "Special Items";

export const DEFAULT_CATEGORIES = [
  "Soups",
  "Starters",
  "Biriyani",
  "Cocktails",
  SPECIAL_CATEGORY,
];

// Merge item-derived categories with the always-present Special category.
export function withSpecialCategory(categories: string[]): string[] {
  return Array.from(new Set([...categories.filter(Boolean), SPECIAL_CATEGORY]));
}
