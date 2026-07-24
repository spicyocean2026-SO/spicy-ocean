import { describe, it, expect } from "vitest";
import { applyResortPrice, applyResortPricing, isResortMarkupExempt } from "@/lib/resortPricing";
import type { MenuItem } from "@/context/RestaurantContext";

const item = (category: string, price: number): MenuItem => ({
  id: category + price,
  name: "Test Item",
  category,
  price,
});

describe("resortPricing", () => {
  it("adds ₹20 to eligible categories", () => {
    expect(applyResortPrice(item("Starters", 299)).price).toBe(319);
    expect(applyResortPrice(item("Biriyani", 249)).price).toBe(269);
  });

  it("leaves Soft Drinks and Indian Breads unchanged", () => {
    expect(applyResortPrice(item("Soft Drinks", 30)).price).toBe(30);
    expect(applyResortPrice(item("Indian Breads", 35)).price).toBe(35);
  });

  it("matches exempt categories case-insensitively and trims whitespace", () => {
    expect(isResortMarkupExempt("soft drinks")).toBe(true);
    expect(isResortMarkupExempt(" Indian Breads ")).toBe(true);
    expect(isResortMarkupExempt("Starters")).toBe(false);
  });

  it("maps a list of items, preserving order", () => {
    const items = [item("Starters", 100), item("Soft Drinks", 30)];
    const result = applyResortPricing(items);
    expect(result.map((i) => i.price)).toEqual([120, 30]);
  });

  it("does not mutate the original item", () => {
    const original = item("Starters", 100);
    applyResortPrice(original);
    expect(original.price).toBe(100);
  });
});
