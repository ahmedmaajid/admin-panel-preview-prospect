import mongoose from "mongoose";
import { ADD_ONS } from "../src/config/pricing.js";
import AddOn from "../src/models/AddOn.js";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is missing.");
  process.exit(1);
}

await mongoose.connect(uri);

for (const [index, item] of ADD_ONS.entries()) {
  await AddOn.updateOne(
    { slug: item.slug },
    {
      $set: { name: item.name, price: item.price, order: index },
      $unset: { maxPrice: "", confirmOnWhatsApp: "" },
      $setOnInsert: { slug: item.slug, description: "", image: "", showAtCheckout: true, isActive: true },
    },
    { upsert: true, runValidators: true }
  );
  console.log(`${item.slug}: Rs ${item.price}`);
}

await AddOn.updateOne({ slug: "express" }, { $set: { isActive: false }, $unset: { maxPrice: "", confirmOnWhatsApp: "" } });
await mongoose.disconnect();
console.log(`Upserted ${ADD_ONS.length} add-ons.`);
