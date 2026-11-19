import mongoose from "mongoose";

const CouponSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  normalizedCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  // Optional historical snapshots from the earlier customer-assigned coupon flow.
  // Shared coupons do not use customer identity for eligibility.
  assignedEmail: { type: String, trim: true, maxlength: 254 },
  normalizedEmail: { type: String, trim: true, lowercase: true, maxlength: 254 },
  customerName: { type: String, trim: true, maxlength: 240, default: "" },
  customerPhone: { type: String, trim: true, maxlength: 40, default: "" },
  discountType: { type: String, required: true, enum: ["fixed", "percentage"] },
  discountValue: { type: Number, required: true, min: 0 },
  minimumOrderAmount: { type: Number, min: 0, default: null },
  startsAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
  status: { type: String, enum: ["active", "reserved", "redeemed", "expired", "cancelled"], default: "active" },
  redeemedAt: { type: Date, default: null },
  redeemedOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
  reservedOrderId: { type: String, default: null },
  reservationExpiresAt: { type: Date, default: null },
}, { timestamps: true, autoIndex: false, autoCreate: false });

// The old global-coupon records have no normalizedCode. The partial index lets
// them remain readable as legacy history while enforcing uniqueness for every
// newly issued, normalized code without rewriting production data.
CouponSchema.index({ normalizedCode: 1 }, { unique: true, partialFilterExpression: { normalizedCode: { $type: "string" } }, name: "coupon_normalized_code_unique" });
CouponSchema.index({ status: 1, expiresAt: 1 }, { name: "coupon_status_expiry" });
CouponSchema.index({ status: 1, reservedOrderId: 1, reservationExpiresAt: 1 }, { name: "coupon_reservation_owner" });

export default mongoose.models.Coupon || mongoose.model("Coupon", CouponSchema);
