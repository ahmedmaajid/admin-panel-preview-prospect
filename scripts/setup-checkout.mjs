// Read-only by default. Apply only after a backup, with checkout traffic paused.
import { createRequire } from "node:module";
import { digest } from "../src/lib/payment-core.js";
import { attemptsFor } from "../src/lib/payment-attempts.js";
import { paymentRevisionFilter } from "../src/lib/payment-storage.js";
const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd());
const { default: mongoose } = await import("mongoose");
const { default: Order } = await import("../src/models/Order.js");
const apply = process.argv.includes("--apply");
if (apply && !process.argv.includes("--backup-confirmed")) throw new Error("Take a verified backup first, then use --apply --backup-confirmed. Pause checkout traffic during migration.");
if (apply && process.env.CHECKOUT_MAINTENANCE !== "true") throw new Error("Set CHECKOUT_MAINTENANCE=true and restart the server before applying the migration. Notifications remain available.");
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000, autoIndex: false });
  const indexes = await Order.collection.indexes();
  const missing = Order.schema.indexes().filter(([keys, options]) => !indexes.some((index) => JSON.stringify(index.key) === JSON.stringify(keys) && Boolean(index.unique) === Boolean(options.unique)));
  const legacy = await Order.find({ checkoutVersion: 2, paymentStartedAt: { $exists: true }, "paymentAttempts.0": { $exists: false } }).select("+ownerHash").lean();
  const conflicts = await Order.aggregate([
    { $match: { checkoutVersion: 2, ownerHash: { $type: "string" }, paymentStartedAt: { $exists: true }, $or: [{ paymentStatus: { $in: ["pending", "authorized"] } }, { paymentReview: true }] } },
    { $group: { _id: { owner: "$ownerHash", mode: "$paymentMode" }, orders: { $push: "$_id" }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]);
  console.log(JSON.stringify({ mode: apply ? "apply" : "read-only", missingIndexes: missing.map(([key]) => key), legacyAttempts: legacy.length, ownersWithConflictingUnresolvedOrders: conflicts.length }, null, 2));
  if (apply) {
    // Add only. Never drop/sync indexes or rename old customer/gateway references.
    await Order.createIndexes();
    for (const order of legacy) {
      const transactions = order.paymentId ? [{ paymentId: order.paymentId, attemptReference: order.orderId, state: order.paymentStatus, amountMinor: order.totalMinor, currency: order.currency, source: "legacy", verifiedAt: order.paidAt }] : [];
      await Order.updateOne({ _id: order._id, updatedAt: order.updatedAt, ...paymentRevisionFilter(order), "paymentAttempts.0": { $exists: false } }, { $set: { paymentAttempts: attemptsFor(order), paymentTransactions: transactions, quoteVersion: order.quoteVersion || 1, paymentRevision: order.paymentRevision || 0 } });
    }
    for (const group of conflicts) {
      for (const id of group.orders) {
        const key = digest(`migration:conflicting-owner:${id}`);
        await Order.updateOne({ _id: id, "paymentEvents.key": { $ne: key } }, { $set: { paymentReview: true }, $addToSet: { paymentReviewReasons: "Multiple legacy unresolved orders for this browser require investigation" }, $push: { paymentEvents: { key, code: "migration_review", source: "migration", receivedAt: new Date() } } });
      }
    }
    console.log("Additive indexes and legacy attempt mapping applied. Restart Next.js to reload the model schema.");
  }
} catch (error) {
  console.error("Checkout migration failed:", error.name, error.code || "");
  process.exitCode = 1;
} finally { await mongoose.disconnect(); }
