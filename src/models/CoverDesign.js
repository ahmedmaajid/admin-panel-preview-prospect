import mongoose from "mongoose";

const CoverDesignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    collection: { type: mongoose.Schema.Types.ObjectId, ref: "CoverCollection", default: null },
    code: { type: String, unique: true, sparse: true, uppercase: true, trim: true, maxlength: 30 },
    description: { type: String, default: "", trim: true, maxlength: 300 },
    image: {
      url: { type: String, required: true },
      publicId: { type: String, required: true },
    },
    sourceFile: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
      format: { type: String, enum: ["", "pdf"], default: "" },
    },
    mockup: { url: { type: String, default: "" }, publicId: { type: String, default: "" } },
    // Kept so older cover records can still be read while they are migrated.
    thumbnail: { type: String, default: "" },
    allowsColour: { type: Boolean, default: false },
    centreLetterEnabled: { type: Boolean },
    centreLetterPreview: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    colours: [{ name: { type: String, trim: true }, hex: { type: String, trim: true } }],
    priceAdd: { type: Number, default: 0, min: 0 },
    order: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

CoverDesignSchema.index({ order: 1, name: 1 });

if (mongoose.models.CoverDesign && !mongoose.models.CoverDesign.schema.path("collection")) {
  mongoose.models.CoverDesign.schema.add({ collection: { type: mongoose.Schema.Types.ObjectId, ref: "CoverCollection", default: null } });
}
if (mongoose.models.CoverDesign && !mongoose.models.CoverDesign.schema.path("mockup")) mongoose.models.CoverDesign.schema.add({ mockup: { url: String, publicId: String } });
if (mongoose.models.CoverDesign && !mongoose.models.CoverDesign.schema.path("centreLetterEnabled")) mongoose.models.CoverDesign.schema.add({ centreLetterEnabled: Boolean, centreLetterPreview: { url: String, publicId: String } });
export default mongoose.models.CoverDesign || mongoose.model("CoverDesign", CoverDesignSchema);
