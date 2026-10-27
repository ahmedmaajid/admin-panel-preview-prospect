import mongoose from "mongoose";

const schema = new mongoose.Schema({
  fontId: { type: String, unique: true, required: true },
  name: { type: String, required: true, maxlength: 80 },
  fileUrl: { type: String, default: "" },
  publicId: { type: String, default: "" },
  originalFilename: String,
  order: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
  archived: { type: Boolean, default: false },
  licenseConfirmed: { type: Boolean, default: false },
}, { timestamps: true });

// Keep the development model compatible when this field is added during HMR.
if (mongoose.models.PersonalisationFont && !mongoose.models.PersonalisationFont.schema.path("archived")) {
  mongoose.models.PersonalisationFont.schema.add({ archived: { type: Boolean, default: false } });
}
export default mongoose.models.PersonalisationFont || mongoose.model("PersonalisationFont", schema);
