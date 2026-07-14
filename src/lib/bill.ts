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
