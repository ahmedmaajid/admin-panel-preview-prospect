import mongoose from "mongoose";

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  key: { type: String, required: true, unique: true },
}, { timestamps: true });

export default mongoose.models.CoverCollection || mongoose.model("CoverCollection", schema);
