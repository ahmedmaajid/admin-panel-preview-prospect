import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd());
const { default: mongoose } = await import("mongoose");

if (!process.argv.includes("--apply")) {
  console.log("No database changes made. Run with --apply to add the tracking ID index.");
  process.exit(0);
}

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing.");
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000, autoIndex: false });
  await mongoose.connection.collection("orders").createIndex(
    { trackingId: 1 },
    { unique: true, partialFilterExpression: { trackingId: { $type: "string" } } },
  );
  console.log("Tracking ID index is ready. Existing orders and catalogue data were not changed.");
} finally {
  await mongoose.disconnect();
}
