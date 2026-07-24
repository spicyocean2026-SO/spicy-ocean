// Resort Take Away price markup rule — shared by the Resort ordering screen.
// Every category gets the markup except these, which stay at menu price.
import type { MenuItem } from "@/context/RestaurantContext";

export const RESORT_MARKUP = 20;
export const RESORT_MARKUP_EXEMPT_CATEGORIES = ["Soft Drinks", "Indian Breads"];

export function isResortMarkupExempt(category: string): boolean {
  return RESORT_MARKUP_EXEMPT_CATEGORIES.some(
    (c) => c.toLowerCase() === category.trim().toLowerCase()
  );
}

export function applyResortPrice(item: MenuItem): MenuItem {
  return isResortMarkupExempt(item.category)
    ? item
    : { ...item, price: item.price + RESORT_MARKUP };
}

export function applyResortPricing(items: MenuItem[]): MenuItem[] {
  return items.map(applyResortPrice);
}
