import mongoose from "mongoose";

const AddOnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    price: { type: Number, required: true, min: 0 },
    image: String,
    description: String,
    showAtCheckout: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.AddOn || mongoose.model("AddOn", AddOnSchema);
