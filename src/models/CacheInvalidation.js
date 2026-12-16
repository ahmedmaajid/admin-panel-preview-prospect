import mongoose from "mongoose";

const { Schema } = mongoose;

const CacheInvalidationSchema = new Schema({
  eventId: { type: String, required: true, unique: true },
  operation: { type: String, required: true },
  tags: { type: [String], required: true },
  status: { type: String, enum: ["pending", "processing", "complete", "failed"], default: "pending", index: true },
  attempts: { type: Number, default: 0 },
  nextAttemptAt: { type: Date, default: Date.now, index: true },
  leaseUntil: { type: Date, default: null },
  lastError: { type: String, default: "" },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

CacheInvalidationSchema.index({ status: 1, nextAttemptAt: 1, leaseUntil: 1 });

export default mongoose.models.CacheInvalidation || mongoose.model("CacheInvalidation", CacheInvalidationSchema);
