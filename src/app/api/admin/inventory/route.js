import { NextResponse } from "next/server";
import { isSameOrigin, requireActiveAdmin } from "@/lib/admin-request";
import { buildInventorySummary } from "@/lib/inventory-summary";
import connectDB from "@/lib/mongodb";
import Product from "@/models/Product";
import StockMovement from "@/models/StockMovement";

function json(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request) {
  if (!isSameOrigin(request)) return json({ message: "Request not allowed." }, 403);

  try {
    if (!await requireActiveAdmin(request)) return json({ message: "Please sign in again." }, 401);

    await connectDB();
    const products = await Product.find({ "optionGroups.options.tracksStock": true })
      .select("name slug isActive acceptingOrders optionGroups")
      .sort({ name: 1 })
      .lean();
    const productIds = products.map((product) => product._id);
    const movements = productIds.length ? await StockMovement.aggregate([
      {
        $match: {
          productId: { $in: productIds },
          kind: "sale",
          state: "applied",
        },
      },
      {
        $group: {
          _id: { productId: "$productId", groupKey: "$groupKey", choiceKey: "$choiceKey" },
          purchased: { $sum: "$quantity" },
        },
      },
    ]) : [];

    return json({ inventory: buildInventorySummary(products, movements) });
  } catch {
    return json({ message: "Inventory is unavailable right now. Please retry." }, 503);
  }
}

