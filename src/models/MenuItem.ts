import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const MenuItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true },
    diet: { type: String, enum: ["VEG", "NON_VEG"], default: "VEG", index: true },
    // FOOD = Dine-In / Take Away menu; TEA_SNACKS = Tea & Snacks menu.
    kind: { type: String, enum: ["FOOD", "TEA_SNACKS"], default: "FOOD", index: true },
  },
  { timestamps: true }
);

export type MenuItemDoc = InferSchemaType<typeof MenuItemSchema>;

export const MenuItem: Model<MenuItemDoc> =
  (mongoose.models.MenuItem as Model<MenuItemDoc>) ||
  mongoose.model<MenuItemDoc>("MenuItem", MenuItemSchema);

// Defaults used to seed the menu collection the first time it is read.
export const DEFAULT_FOOD_ITEMS = [
  { name: "Tomato Soup", price: 120, category: "Soups", diet: "VEG" },
  { name: "Sweet Corn Soup", price: 130, category: "Soups", diet: "VEG" },
  { name: "Manchow Soup", price: 140, category: "Soups", diet: "VEG" },
  { name: "Hot & Sour Soup", price: 130, category: "Soups", diet: "VEG" },
  { name: "Paneer Tikka", price: 220, category: "Starters", diet: "VEG" },
  { name: "Chicken 65", price: 250, category: "Starters", diet: "NON_VEG" },
  { name: "Gobi Manchurian", price: 180, category: "Starters", diet: "VEG" },
  { name: "Fish Fry", price: 280, category: "Starters", diet: "NON_VEG" },
  { name: "Prawns Fry", price: 320, category: "Starters", diet: "NON_VEG" },
  { name: "Chicken Dum Biriyani", price: 280, category: "Biriyani", diet: "NON_VEG" },
  { name: "Mutton Biriyani", price: 350, category: "Biriyani", diet: "NON_VEG" },
  { name: "Prawns Biriyani", price: 380, category: "Biriyani", diet: "NON_VEG" },
  { name: "Veg Biriyani", price: 200, category: "Biriyani", diet: "VEG" },
  { name: "Egg Biriyani", price: 220, category: "Biriyani", diet: "NON_VEG" },
  { name: "Mango Lassi", price: 100, category: "Cocktails", diet: "VEG" },
  { name: "Blue Lagoon", price: 150, category: "Cocktails", diet: "VEG" },
  { name: "Mojito", price: 140, category: "Cocktails", diet: "VEG" },
  { name: "Watermelon Cooler", price: 120, category: "Cocktails", diet: "VEG" },
].map((i) => ({ ...i, kind: "FOOD" as const }));

export const DEFAULT_TEA_SNACKS_ITEMS = [
  { name: "Special Tea", price: 30, category: "Tea", diet: "VEG" },
  { name: "Ginger Tea", price: 35, category: "Tea", diet: "VEG" },
  { name: "Lemon Tea", price: 35, category: "Tea", diet: "VEG" },
  { name: "Coffee", price: 40, category: "Tea", diet: "VEG" },
  { name: "Milk", price: 25, category: "Tea", diet: "VEG" },
  { name: "Samosa", price: 20, category: "Veg Snacks", diet: "VEG" },
  { name: "Corn Samosa", price: 25, category: "Veg Snacks", diet: "VEG" },
  { name: "Veg Rolls", price: 40, category: "Veg Snacks", diet: "VEG" },
  { name: "French Fries", price: 80, category: "Veg Snacks", diet: "VEG" },
  { name: "Chicken Popcorn", price: 120, category: "Non-Veg Snacks", diet: "NON_VEG" },
  { name: "Chicken Nuggets", price: 130, category: "Non-Veg Snacks", diet: "NON_VEG" },
  { name: "Chicken Rolls", price: 100, category: "Non-Veg Snacks", diet: "NON_VEG" },
].map((i) => ({ ...i, kind: "TEA_SNACKS" as const }));
