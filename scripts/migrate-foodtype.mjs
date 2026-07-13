// One-time (idempotent) migration:
//  - "Veg X" / "Non Veg X" categories -> base category "X" + foodType flag
//  - categories without a prefix -> keep category, guess foodType from name
// Usage: npm run migrate:foodtype
import { readFileSync } from "node:fs";
import mongoose from "mongoose";

const env = readFileSync(".env.local", "utf8");
const uri = env.split(/\r?\n/).find((l) => l.startsWith("MONGODB_URI="))?.slice("MONGODB_URI=".length).trim();
if (!uri) { console.error("MONGODB_URI not set"); process.exit(1); }

const NON_VEG_KEYWORDS = [
  "chicken", "mutton", "fish", "prawn", "egg", "meat", "crab", "lamb", "beef",
  "keema", "kheema", "gosht", "murg", "tangdi", "seafood", "pomfret", "squid", "65",
];
const guessFoodType = (name) =>
  NON_VEG_KEYWORDS.some((k) => name.toLowerCase().includes(k)) ? "NON_VEG" : "VEG";

// Returns { foodType, base } if the category carries a veg/non-veg prefix.
function stripPrefix(category) {
  const nv = category.match(/^non[\s-]*veg[\s-]+(.*)$/i);
  if (nv && nv[1].trim()) return { foodType: "NON_VEG", base: nv[1].trim() };
  const v = category.match(/^veg[\s-]+(.*)$/i);
  if (v && v[1].trim()) return { foodType: "VEG", base: v[1].trim() };
  return null;
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
const Menu = mongoose.connection.collection("menuitems");
const all = await Menu.find({}).toArray();
console.log("menu items:", all.length);

let renamed = 0, tagged = 0, skipped = 0;
for (const item of all) {
  const update = {};
  const pref = stripPrefix(item.category || "");
  if (pref) {
    update.foodType = pref.foodType;
    if (pref.base !== item.category) update.category = pref.base;
    renamed++;
  } else if (!item.foodType) {
    update.foodType = guessFoodType(item.name || "");
    tagged++;
  } else {
    skipped++;
    continue;
  }
  await Menu.updateOne({ _id: item._id }, { $set: update });
}

console.log(`✓ prefix-split: ${renamed}, name-guessed: ${tagged}, unchanged: ${skipped}`);

// Show resulting categories + veg/non-veg counts
const summary = await Menu.aggregate([
  { $group: { _id: { category: "$category", foodType: "$foodType" }, n: { $sum: 1 } } },
  { $sort: { "_id.category": 1 } },
]).toArray();
console.log("categories now:");
for (const s of summary) console.log(`  ${s._id.category} [${s._id.foodType}] = ${s.n}`);

await mongoose.disconnect();
console.log("Done.");
