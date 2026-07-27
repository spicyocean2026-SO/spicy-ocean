// Seed a test account + sample profile into the configured MongoDB.
// Usage: npm run seed
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Load variables from .env.local into process.env (only those not already set).
try {
  const env = readFileSync(".env.local", "utf8");
  for (const line of env.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {
  /* .env.local optional if vars already in environment */
}

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("MONGODB_URI is not set (.env.local).");
  process.exit(1);
}

// Schemas mirror src/models/* so we write to the same collections (users, profiles).
const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["owner", "cashier", "server", "kitchen"], default: "server" },
  },
  { timestamps: true }
);
const ProfileSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "primary" },
    firstName: String,
    lastName: String,
    email: String,
    countryCode: String,
    mobile: String,
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", UserSchema);
const Profile = mongoose.models.Profile || mongoose.model("Profile", ProfileSchema);

// Minimal category, supplier and expense schemas to seed data into the same collections
const CategorySchema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true, unique: true }, icon: String, color: String, status: { type: String, enum: ["active", "inactive"], default: "active" } },
  { timestamps: true }
);
const SupplierSchema = new mongoose.Schema(
  { supplierName: { type: String, required: true, trim: true }, phone: String, email: String, address: String, GST: String, status: { type: String, enum: ["active", "inactive"], default: "active" } },
  { timestamps: true }
);
// Mirrors the nested src/models/Expense.ts shape: one document per calendar day,
// holding an `items` array (each item = one purchased line).
const ExpenseItemSchema = new mongoose.Schema(
  {
    itemName: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    subcategory: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    unit: { type: String, required: true, default: "Unit" },
    costPerUnit: { type: Number, required: true, min: 0, default: 0 },
    totalCost: { type: Number, required: true, min: 0, default: 0 },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
    invoiceNumber: { type: String, default: "" },
    paymentMethod: { type: String, default: "Cash" },
    status: { type: String, enum: ["paid", "pending"], default: "paid" },
    notes: { type: String, default: "" },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
const ExpenseSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, unique: true },
    totalCost: { type: Number, required: true, min: 0, default: 0 },
    items: { type: [ExpenseItemSchema], default: [] },
  },
  { timestamps: true }
);

const Category = mongoose.models.Category || mongoose.model("Category", CategorySchema);
const Supplier = mongoose.models.Supplier || mongoose.model("Supplier", SupplierSchema);
const Expense = mongoose.models.Expense || mongoose.model("Expense", ExpenseSchema);

const TEST_USER = { username: "testadmin", password: "Test@1234" };
const SAMPLE_PROFILE = {
  key: "primary",
  firstName: "Test",
  lastName: "User",
  email: "test@spicyocean.local",
  countryCode: "+91",
  mobile: "90000-00000",
};

async function main() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  console.log("Connected to:", mongoose.connection.name);

  const passwordHash = await bcrypt.hash(TEST_USER.password, 10);
  await User.findOneAndUpdate(
    { username: TEST_USER.username },
    { $set: { passwordHash, role: "owner" }, $setOnInsert: { username: TEST_USER.username } },
    { upsert: true, new: true }
  );
  console.log(`✓ Test user ready -> username: ${TEST_USER.username} / password: ${TEST_USER.password} (role: owner)`);

  await Profile.findOneAndUpdate(
    { key: "primary" },
    { $set: SAMPLE_PROFILE },
    { upsert: true, new: true }
  );
  console.log("✓ Sample profile seeded:", `${SAMPLE_PROFILE.firstName} ${SAMPLE_PROFILE.lastName}`);

  const StoreSettingsSchema = new mongoose.Schema(
    {
      key: { type: String, required: true, unique: true, default: "primary" },
      merchantUpiId: { type: String, default: "Q034232909@ybl" },
      merchantName: { type: String, default: "Spicy Ocean" },
      currency: { type: String, default: "INR" },
      paymentProvider: { type: String, default: "upi" },
    },
    { timestamps: true }
  );
  const StoreSettings = mongoose.models.StoreSettings || mongoose.model("StoreSettings", StoreSettingsSchema);
  await StoreSettings.findOneAndUpdate(
    { key: "primary" },
    { $set: { merchantUpiId: "Q034232909@ybl", merchantName: "Spicy Ocean", currency: "INR", paymentProvider: "upi" } },
    { upsert: true, new: true }
  );
  console.log("✓ Store settings seeded with dynamic UPI ID");

  // Seed some categories and suppliers
  const categories = [
    { name: "Vegetables", icon: "", color: "green" },
    { name: "Beverages", icon: "", color: "blue" },
    { name: "Dairy", icon: "", color: "yellow" },
  ];
  const createdCategories = [];
  for (const c of categories) {
    const doc = await Category.findOneAndUpdate({ name: c.name }, { $set: c }, { upsert: true, new: true });
    createdCategories.push(doc);
  }
  console.log(`✓ Seeded ${createdCategories.length} categories`);

  const suppliers = [
    { supplierName: "Local Farm", phone: "90000-11111" },
    { supplierName: "Beverage Co", phone: "90000-22222" },
  ];
  const createdSuppliers = [];
  for (const s of suppliers) {
    const doc = await Supplier.findOneAndUpdate({ supplierName: s.supplierName }, { $set: s }, { upsert: true, new: true });
    createdSuppliers.push(doc);
  }
  console.log(`✓ Seeded ${createdSuppliers.length} suppliers`);

  // Seed sample expense items, all pushed into today's single day-document
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const sampleItems = [
    {
      itemName: "Tomatoes",
      category: createdCategories[0]._id,
      quantity: 10,
      unit: "kg",
      costPerUnit: 30,
      totalCost: 300,
      supplier: createdSuppliers[0]._id,
      invoiceNumber: "INV-1001",
      paymentMethod: "Cash",
      status: "paid",
    },
    {
      itemName: "Milk",
      category: createdCategories[2]._id,
      quantity: 20,
      unit: "ltr",
      costPerUnit: 40,
      totalCost: 800,
      supplier: createdSuppliers[1]._id,
      invoiceNumber: "INV-1002",
      paymentMethod: "UPI",
      status: "paid",
    },
  ];

  let expenseDay = await Expense.findOne({ date: today });
  if (!expenseDay) {
    expenseDay = new Expense({ date: today, totalCost: 0, items: [] });
  }
  for (const item of sampleItems) {
    const alreadySeeded = expenseDay.items.some((existing) => existing.invoiceNumber === item.invoiceNumber);
    if (!alreadySeeded) expenseDay.items.push(item);
  }
  expenseDay.totalCost = expenseDay.items.reduce((sum, item) => sum + (item.totalCost || 0), 0);
  await expenseDay.save();
  console.log(`✓ Seeded ${sampleItems.length} expense items into ${today.toISOString().slice(0, 10)}'s document`);

  await mongoose.disconnect();
  console.log("Done.");
}

main().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
