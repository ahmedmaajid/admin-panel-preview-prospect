import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import CoverDesign from "@/models/CoverDesign";
import { normaliseCoverOrder, swapCoverOrder } from "@/config/cover-order";

export async function saveCoverOrder({ id, order, create }) {
  await connectDB();
  const locks = mongoose.connection.db.collection("coverorderlocks");
  await locks.updateOne({ _id: "catalogue" }, { $setOnInsert: { version: 0 } }, { upsert: true });
  const session = await mongoose.startSession();
  let selectedId = id;
  let result;
  try {
    await session.withTransaction(async () => {
      await locks.updateOne({ _id: "catalogue" }, { $inc: { version: 1 } }, { session });
      // Existing hidden legacy designs follow the active collection.
      let rows = normaliseCoverOrder(await CoverDesign.find().session(session).lean());
      if (create) {
        const [cover] = await CoverDesign.create([create], { session });
        selectedId = String(cover._id);
        const position = order === 0 ? rows.length + 1 : order;
        if (position < 1 || position > rows.length + 1) throw Object.assign(new Error("Choose an available display position."), { status: 400 });
        rows.splice(position - 1, 0, cover.toObject());
        rows = rows.map((row, i) => ({ ...row, order: i + 1 }));
      } else {
        if (!rows.some(row => String(row._id) === id)) throw Object.assign(new Error("Cover not found."), { status: 404 });
        if (order > rows.length) throw Object.assign(new Error("Choose an available display position."), { status: 400 });
        const selected = rows.find(row => String(row._id) === id);
        if ((selected.isActive !== false) !== (rows[order - 1].isActive !== false)) throw Object.assign(new Error("Choose a position among covers with the same active status."), { status: 400 });
        rows = swapCoverOrder(rows, id, order);
      }
      await CoverDesign.bulkWrite(rows.map(row => ({ updateOne: { filter: { _id: row._id }, update: { $set: { order: row.order } } } })), { session });
      result = rows;
    });
  } finally { await session.endSession(); }
  return { coverDesign: result.find(row => String(row._id) === selectedId), coverDesigns: result };
}
