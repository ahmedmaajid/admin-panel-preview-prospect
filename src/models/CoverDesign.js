import mongoose from "mongoose";

const CoverDesignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },          // "Design A - Botanical"
    thumbnail: { type: String, required: true },     // Cloudinary URL
    allowsColour: { type: Boolean, default: false }, // show colour palette?
    colours: [{ name: String, hex: String }],        // pre-fed hex codes
    priceAdd: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.CoverDesign || mongoose.model("CoverDesign", CoverDesignSchema);
