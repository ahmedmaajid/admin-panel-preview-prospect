import mongoose from "mongoose";

const { Schema } = mongoose;

const BindingPricingSettingsSchema = new Schema({
  key: { type: String, required: true, unique: true, default: "binding-pricing" },
  bindings: [{ value: { type: String, required: true }, label: { type: String, required: true }, surcharge: { type: Number, required: true, min: 0, max: 1000000, validate: Number.isSafeInteger }, active: { type: Boolean, default: true } }],
  spiralColours: [{ value: { type: String, required: true }, label: { type: String, required: true }, hex: { type: String, required: true }, active: { type: Boolean, default: true } }],
  bandColours: [{ value: { type: String, required: true }, label: { type: String, required: true }, hex: { type: String, required: true }, active: { type: Boolean, default: true } }],
  ribbonColours: [{ value: { type: String, required: true }, label: { type: String, required: true }, hex: { type: String, required: true }, active: { type: Boolean, default: true } }],
  solidCoverColours: [{ value: { type: String, required: true }, label: { type: String, required: true }, hex: { type: String, required: true }, group: { type: String, required: true }, active: { type: Boolean, default: true } }],
  printedLetteringColours: [{ value: { type: String, required: true }, label: { type: String, required: true }, hex: { type: String, required: true }, active: { type: Boolean, default: true } }],
  updatedBy: String,
}, { timestamps: true, autoIndex: false, autoCreate: false });

export default mongoose.models.BindingPricingSettings || mongoose.model("BindingPricingSettings", BindingPricingSettingsSchema);
