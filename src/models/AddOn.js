import mongoose from "mongoose";

const AddOnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },          // "Gift wrapping"
    slug: { type: String, required: true, unique: true },
    price: { type: Number, required: true, min: 0 }, // whole rupees (starting price if it varies)
    maxPrice: Number,                                // e.g. express service up to 1000
    confirmOnWhatsApp: { type: Boolean, default: false }, // final price agreed on WhatsApp
    image: String,                                   // small thumbnail
    description: String,                             // "Wrapped in Colour Press paper"
    showAtCheckout: { type: Boolean, default: true },// suggest it in the cart too
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },             // display order
  },
  { timestamps: true }
);

export default mongoose.models.AddOn || mongoose.model("AddOn", AddOnSchema);
