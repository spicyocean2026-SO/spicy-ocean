// One-time (idempotent) migration:
// Old shape: one "expenses" document per purchased item (itemName, category, quantity, ... at top level).
// New shape: one "expenses" document per calendar date, holding an `items` array of the same fields.
//
// This script reads every raw document in the "expenses" collection, groups the OLD-shaped ones
// (no `items` array yet) by calendar day, and either merges them into an existing NEW-shaped
// document for that day or inserts a fresh one. The original old-shaped documents are then removed.
// Re-running this script after a successful migration is a no-op (no old-shaped docs left to find).
//
// Usage: npm run migrate:expenses -- --dry-run   (report only, no writes)
//        npm run migrate:expenses                 (apply the migration)
import { readFileSync } from "node:fs";
import mongoose from "mongoose";

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      const env = readFileSync(file, "utf8");
      for (const line of env.split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
      }
      return;
    } catch {
      /* try next file */
    }
  }
}
loadEnv();

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("MONGODB_URI is not set (.env / .env.local).");
  process.exit(1);
}

const DRY_RUN = process.argv.includes("--dry-run");

function dayKey(date) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function toItemSubdoc(oldDoc) {
  return {
    _id: oldDoc._id,
    itemName: oldDoc.itemName,
    category: oldDoc.category,
    subcategory: oldDoc.subcategory ?? "",
    quantity: oldDoc.quantity ?? 0,
    unit: oldDoc.unit ?? "Unit",
    costPerUnit: oldDoc.costPerUnit ?? 0,
    totalCost: oldDoc.totalCost ?? (oldDoc.quantity ?? 0) * (oldDoc.costPerUnit ?? 0),
    supplier: oldDoc.supplier,
    invoiceNumber: oldDoc.invoiceNumber ?? "",
    paymentMethod: oldDoc.paymentMethod ?? "Cash",
    status: oldDoc.status ?? "paid",
    notes: oldDoc.notes ?? "",
    createdBy: oldDoc.createdBy,
    updatedBy: oldDoc.updatedBy,
    deletedAt: oldDoc.deletedAt ?? null,
    createdAt: oldDoc.createdAt ?? new Date(),
    updatedAt: oldDoc.updatedAt ?? new Date(),
  };
}

function sumActive(items) {
  return items.filter((i) => !i.deletedAt).reduce((sum, i) => sum + (i.totalCost || 0), 0);
}

async function main() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  console.log("Connected to:", mongoose.connection.name, DRY_RUN ? "(dry run)" : "");

  const Expenses = mongoose.connection.collection("expenses");
  const all = await Expenses.find({}).toArray();

  const oldDocs = all.filter((doc) => !Array.isArray(doc.items));
  const newDocsByDay = new Map(
    all.filter((doc) => Array.isArray(doc.items)).map((doc) => [dayKey(doc.date), doc])
  );

  console.log(`Found ${all.length} total documents: ${oldDocs.length} old-shaped item docs, ${newDocsByDay.size} already-migrated day docs.`);

  if (oldDocs.length === 0) {
    console.log("Nothing to migrate.");
    await mongoose.disconnect();
    return;
  }

  const oldByDay = new Map();
  for (const doc of oldDocs) {
    const key = dayKey(doc.date);
    if (!oldByDay.has(key)) oldByDay.set(key, []);
    oldByDay.get(key).push(doc);
  }

  let created = 0;
  let merged = 0;
  let itemCount = 0;
  const migratedOldIds = [];

  for (const [key, group] of oldByDay) {
    const dayDate = new Date(key);
    const newItems = group.map(toItemSubdoc);
    itemCount += newItems.length;
    migratedOldIds.push(...group.map((d) => d._id));

    const existing = newDocsByDay.get(key);
    if (existing) {
      const existingIds = new Set(existing.items.map((i) => String(i._id)));
      const toAdd = newItems.filter((i) => !existingIds.has(String(i._id)));
      const mergedItems = [...existing.items, ...toAdd];
      console.log(`${DRY_RUN ? "[dry-run] would merge" : "Merging"} ${toAdd.length} item(s) into existing ${dayDate.toISOString().slice(0, 10)} document (${existing._id})`);
      if (!DRY_RUN) {
        await Expenses.updateOne(
          { _id: existing._id },
          { $set: { items: mergedItems, totalCost: sumActive(mergedItems), updatedAt: new Date() } }
        );
      }
      merged += 1;
    } else {
      console.log(`${DRY_RUN ? "[dry-run] would create" : "Creating"} day document for ${dayDate.toISOString().slice(0, 10)} with ${newItems.length} item(s)`);
      if (!DRY_RUN) {
        await Expenses.insertOne({
          date: dayDate,
          totalCost: sumActive(newItems),
          items: newItems,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
      created += 1;
    }
  }

  if (!DRY_RUN) {
    const result = await Expenses.deleteMany({ _id: { $in: migratedOldIds } });
    console.log(`Removed ${result.deletedCount} old-shaped source documents.`);
  }

  console.log(
    `${DRY_RUN ? "[dry-run] Summary" : "Done"}: ${itemCount} items across ${oldByDay.size} day(s) — ${created} new day document(s), ${merged} merged into existing day document(s).`
  );

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error("Migration failed:", e.message);
  process.exit(1);
});
