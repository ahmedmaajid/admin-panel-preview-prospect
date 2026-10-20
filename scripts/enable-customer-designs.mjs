import mongoose from "mongoose";
import Product from "../src/models/Product.js";

// The client brief allows customer-supplied covers for planners and notebooks.
// Update this permission only; preserve prices, assets and other product options.
try {
  await mongoose.connect(process.env.MONGODB_URI, { family: 4, serverSelectionTimeoutMS: 5000 });
  const result = await Product.updateMany(
    { type: { $in: ["planner", "notebook"] }, "customisation.allowOwnDesign": { $ne: true } },
    { $set: { "customisation.allowOwnDesign": true } },
  );
  console.log(`Enabled customer cover PDFs for ${result.modifiedCount} planners/notebooks.`);
} catch (error) {
  console.error(`Could not update product permissions (${error.code || error.name}).`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
