import mongoose from "mongoose";

// Independent from MongoDB IDs. Gaps after failed writes are intentional.
const schema = new mongoose.Schema({ _id: String, value: { type: Number, default: 0 } }, { versionKey: false });
export default mongoose.models.OrderCounter || mongoose.model("OrderCounter", schema);
