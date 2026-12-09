import mongoose from "mongoose";
import Order from "@/models/Order";
import Product from "@/models/Product";
import StockMovement from "@/models/StockMovement";

// Each tracked option is decremented with one atomic product-document update.
// The movement key is stored on that choice in the same update, making retries
// safe even on local standalone MongoDB, where transactions are unavailable.
export async function deductPaidOrderStock(orderId) {
  const order = await Order.findOne({ orderId, paymentStatus: "paid", paymentReview: { $ne: true } }).lean();
  if (!order) return { ok: true, skipped: true };
  const stockLines = [];
  (order.items || []).forEach((item, itemIndex) => (item.optionSelections || []).forEach((group) => (group.choices || []).filter((choice) => choice.tracksStock).forEach((choice) => stockLines.push({ item, itemIndex, group, choice }))));
  if (!stockLines.length) return { ok: true, skipped: true };

  for (const { item, itemIndex, group, choice } of stockLines) {
    if (!item.product || !mongoose.isValidObjectId(item.product)) {
      await Order.updateOne({ _id: order._id }, { $set: { inventoryReview: true, inventoryReviewReason: "A tracked product could not be found." } });
      return { ok: false };
    }
    const key = `${orderId}:${itemIndex}:${group.groupKey}:${choice.key}`;
    let movement = await StockMovement.findOne({ key }).lean();
    if (!movement) {
      try {
        movement = await StockMovement.create({ key, orderId, productId: item.product, groupKey: group.groupKey, choiceKey: choice.key, productName: item.name, choiceName: choice.name, quantity: item.quantity, kind: "sale", state: "pending" });
        movement = movement.toObject();
      } catch (error) {
        if (error.code !== 11000) throw error;
        movement = await StockMovement.findOne({ key }).lean();
      }
    }
    if (movement.state === "applied") continue;
    if (movement.state === "out_of_stock") {
      await Order.updateOne({ _id: order._id }, { $set: { inventoryReview: true, inventoryReviewReason: `${choice.name} ran out before payment was confirmed.` } });
      return { ok: false };
    }
    const productId = new mongoose.Types.ObjectId(item.product);
    const stockFilter = {
      _id: productId,
      optionGroups: { $elemMatch: {
        key: group.groupKey,
        options: { $elemMatch: { key: choice.key, tracksStock: true, stockQuantity: { $gte: item.quantity }, appliedStockMovements: { $ne: key } } },
      } },
    };
    const updated = await Product.updateOne(stockFilter,
      { $inc: { "optionGroups.$[g].options.$[o].stockQuantity": -item.quantity }, $addToSet: { "optionGroups.$[g].options.$[o].appliedStockMovements": key } },
      { arrayFilters: [{ "g.key": group.groupKey }, { "o.key": choice.key, "o.tracksStock": true, "o.stockQuantity": { $gte: item.quantity } }] });
    if (!updated.modifiedCount) {
      const alreadyApplied = await Product.exists({ _id: productId, optionGroups: { $elemMatch: {
        key: group.groupKey, options: { $elemMatch: { key: choice.key, appliedStockMovements: key } },
      } } });
      if (!alreadyApplied) {
        await StockMovement.updateOne({ key }, { $set: { state: "out_of_stock" } });
        await Order.updateOne({ _id: order._id }, { $set: { inventoryReview: true, inventoryReviewReason: `${choice.name} ran out before payment was confirmed.` } });
        return { ok: false };
      }
    }
    await StockMovement.updateOne({ key }, { $set: { state: "applied" } });
  }
  await Order.updateOne({ _id: order._id }, { $set: { inventoryDeductedAt: new Date(), inventoryReview: false, inventoryReviewReason: "" } });
  return { ok: true };
}
