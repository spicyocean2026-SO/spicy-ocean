// Single source of truth for bill math, shared by the client (live preview)
// and the server (authoritative values persisted on the order).
//
// Per business rules: NO tax line. Grand Total = Subtotal - Discount.

export type DiscountType = "amount" | "percentage";

export interface BillLine {
  price: number;
  quantity: number;
}

export interface BillTotals {
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  grandTotal: number;
}

// The kitchen prints each re-order of an item as its own line (see the order
// items API), so a table's running order can hold several lines for the same
// menu item across batches/rounds. The customer invoice should read as one
// line per item with the combined quantity — this collapses those lines.
export function mergeBillItems<T extends { menuItem: { id: string }; quantity: number }>(items: T[]): T[] {
  const merged = new Map<string, T>();
  for (const item of items) {
    const key = item.menuItem.id;
    const existing = merged.get(key);
    if (existing) {
      merged.set(key, { ...existing, quantity: existing.quantity + item.quantity } as T);
    } else {
      merged.set(key, item);
    }
  }
  return Array.from(merged.values());
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function computeBill(
  items: BillLine[],
  discountType: DiscountType = "amount",
  discountValue = 0,
): BillTotals {
  const subtotal = round2(
    (items ?? []).reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0),
  );

  const value = Number.isFinite(discountValue) ? Math.max(0, discountValue) : 0;

  let discountAmount =
    discountType === "percentage"
      ? round2((subtotal * Math.min(value, 100)) / 100)
      : round2(value);

  // A discount can never exceed the subtotal or go negative.
  discountAmount = Math.min(Math.max(discountAmount, 0), subtotal);

  const grandTotal = round2(subtotal - discountAmount);

  return { subtotal, discountType, discountValue: value, discountAmount, grandTotal };
}
