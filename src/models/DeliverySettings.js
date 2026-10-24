import mongoose from "mongoose";

const { Schema } = mongoose;

const DeliverySettingsSchema = new Schema({
  key: { type: String, required: true, unique: true, default: "delivery" },
  normalMinWorkingDays: { type: Number, required: true, default: 7, min: 1, max: 60 },
  normalMaxWorkingDays: { type: Number, required: true, default: 10, min: 1, max: 60 },
  temporaryOverride: {
    enabled: { type: Boolean, default: false },
    minWorkingDays: { type: Number, default: 7, min: 1, max: 60 },
    maxWorkingDays: { type: Number, default: 10, min: 1, max: 60 },
    startsOn: String,
    endsOn: String,
  },
  nonWorkingDays: [{ _id: false, date: String, name: String, excluded: { type: Boolean, default: true } }],
  updatedBy: String,
}, { timestamps: true, autoIndex: false, autoCreate: false });

export default mongoose.models.DeliverySettings || mongoose.model("DeliverySettings", DeliverySettingsSchema);
