import mongoose from "mongoose";
import connectDB from "../src/lib/mongodb.js";
import Coupon from "../src/models/Coupon.js";
import Order from "../src/models/Order.js";
import { planCouponMigration } from "../src/lib/coupon-migration.js";

const apply = process.argv.includes("--apply");
const unknownArgs = process.argv.slice(2).filter(arg => arg !== "--apply" && arg !== "--dry-run");
if (unknownArgs.length) {
  console.error(`Unknown option: ${unknownArgs[0]}`);
  process.exitCode = 2;
} else {
  try {
    await connectDB();
    const [coupons, orderSnapshots] = await Promise.all([
      Coupon.collection.find({}).toArray(),
      Order.collection.find({ coupon: { $exists: true } }, {
        projection: { _id: 1, orderId: 1, orderReference: 1, createdAt: 1, paidAt: 1, channel: 1, status: 1, paymentStatus: 1, paymentStartedAt: 1, paymentReview: 1, checkoutVersion: 1, captureVerified: 1, coupon: 1 },
      }).toArray(),
    ]);
    const plan = planCouponMigration(coupons, orderSnapshots);
    const report = {
      mode: apply ? "apply" : "dry-run",
      scannedCoupons: coupons.length,
      scannedOrdersWithCoupon: orderSnapshots.length,
      plannedUpdates: plan.updates.length,
      resultingStatuses: plan.counts,
      manualReviewCount: plan.review.length,
      manualReview: plan.review,
    };
    if (!apply) {
      console.log(JSON.stringify(report, null, 2));
      console.log("Dry run only. No database documents were changed. Re-run with --apply to write the listed safe updates.");
    } else if (plan.updates.length) {
      const result = await Coupon.collection.bulkWrite(plan.updates.map(({ filter, set }) => ({
        updateOne: { filter, update: { $set: set } },
      })), { ordered: false });
      report.matchedUpdates = result.matchedCount;
      report.modifiedDocuments = result.modifiedCount;
      report.skippedDuringWrite = plan.updates.length - result.matchedCount;
      console.log(JSON.stringify(report, null, 2));
      if (report.skippedDuringWrite) process.exitCode = 1;
    } else {
      console.log(JSON.stringify({ ...report, matchedUpdates: 0, modifiedDocuments: 0, skippedDuringWrite: 0 }, null, 2));
    }
  } catch (error) {
    console.error("Coupon migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
