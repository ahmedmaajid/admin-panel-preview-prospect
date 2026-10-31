// Run once with: node --env-file=.env.local scripts/backfill-planner-cards.mjs
// Copies the existing five planner shop cards into editable product fields.
// Products already configured in admin are never overwritten.
import mongoose from "mongoose";

const cards = [
  ["2027-daily-planner", 1, "Daily Planner", "Daily Planner", "Plan each day", "/images/layouts/daily.jpeg"],
  ["2027-weekly-planner", 2, "Weekly Planner", "Weekly Planner", "See your week together", "/images/layouts/weekly.jpeg"],
  ["planner-and-notebook", 3, "Notebook Planner", "Notebook Planner", "Room for plans and notes", "/images/layouts/notebook-planner.jpeg"],
  ["2027-dated-diary-one-day-per-page", 4, "Dated Diary — Full Page per Day", "Full-page diary", "One page per day", "/images/layouts/dated-full.png"],
  ["2027-dated-diary-two-days-per-page", 5, "Dated Diary — Half Page per Day", "Half-page diary", "Two days per page", "/images/layouts/dated-half.png"],
];

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
await mongoose.connect(process.env.MONGODB_URI, { family: 4, serverSelectionTimeoutMS: 20000 });
try {
  const products = mongoose.connection.db.collection("products");
  let updated = 0;
  for (const [slug, order, title, shortTitle, caption, image] of cards) {
    const result = await products.updateOne(
      { slug, type: "planner", $or: [{ plannerCard: { $exists: false } }, { "plannerCard.enabled": { $exists: false } }] },
      { $set: { plannerCard: { enabled: true, order, title, shortTitle, caption, image } } },
    );
    if (!result.matchedCount && !await products.findOne({ slug, type: "planner", "plannerCard.enabled": { $exists: true } }, { projection: { _id: 1 } })) {
      throw new Error(`Expected planner product missing: ${slug}`);
    }
    updated += result.modifiedCount;
  }
  console.log(`Configured ${updated} planner cards. Existing admin settings were preserved.`);
} finally {
  await mongoose.disconnect();
}
