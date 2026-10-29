import mongoose from "mongoose";

// Offline orders entered by the team. These are workshop records, never a claim
// that a payment gateway transaction was captured or verified.
const schema = new mongoose.Schema({
  reference: { type: String, required: true, unique: true },
  customer: { type: String, required: true, maxlength: 160 },
  phone: { type: String, required: true, maxlength: 50 },
  product: { type: String, required: true, maxlength: 200 },
  layout: { type: String, maxlength: 100 }, cover: { type: String, maxlength: 100 },
  binding: { type: String, maxlength: 100 }, paper: { type: String, maxlength: 100 }, finish: { type: String, maxlength: 100 },
  personalisation: { type: String, maxlength: 500 }, delivery: { type: String, maxlength: 500 },
  quantity: { type: Number, min: 1, max: 10000, required: true }, total: { type: Number, min: 0, required: true },
  paymentNote: { type: String, maxlength: 500 }, notes: { type: String, maxlength: 1000 },
  enteredBy: { type: String, required: true },
}, { timestamps: true });
export default mongoose.models.WorkshopOrder || mongoose.model("WorkshopOrder", schema);
