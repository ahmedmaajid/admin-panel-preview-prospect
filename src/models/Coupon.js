import mongoose from "mongoose";

const CouponSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  discountType: { type: String, required: true, enum: ["fixed", "percentage"] },
  discountValue: { type: Number, required: true, min: 0 },
  minimumOrderAmount: { type: Number, min: 0, default: null },
  startsAt: { type: Date, default: null },
  expiresAt: { type: Date, default: null },
  isActive: { type: Boolean, default: false },
}, { timestamps: true, autoIndex: false, autoCreate: false });

CouponSchema.index({ code: 1 }, { unique: true, name: "coupon_code_unique" });

export default mongoose.models.Coupon || mongoose.model("Coupon", CouponSchema);
