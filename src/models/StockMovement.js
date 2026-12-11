import mongoose from "mongoose";

const StockMovementSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  orderId: { type: String, required: true, index: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  groupKey: { type: String, required: true },
  choiceKey: { type: String, required: true },
  productName: { type: String, required: true },
  choiceName: { type: String, required: true },
  quantity: { type: Number, required: true },
  kind: { type: String, enum: ["sale", "adjustment"], default: "sale" },
  state: { type: String, enum: ["pending", "applied", "out_of_stock"], default: "pending" },
  note: { type: String, default: "" },
}, { timestamps: true });

export default mongoose.models.StockMovement || mongoose.model("StockMovement", StockMovementSchema);
