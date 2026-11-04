import { NextResponse } from "next/server";
import { requireActiveAdmin } from "@/lib/admin-request";
import Order from "@/models/Order";
import { financialAggregationStages, orderFinancials } from "@/lib/order-financials";


export async function GET(request) {
  try {
    if (!await requireActiveAdmin(request)) return NextResponse.json({ message: "Please sign in again." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const orders = await Order.find().sort({ createdAt: -1 }).limit(6).lean();
    const processing = await Order.countDocuments({ status: "processing" });
    const [financials = {}] = await Order.aggregate(financialAggregationStages());
    const money = value => `LKR ${Number(value || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;
    return NextResponse.json({
      demo: false,
      stats: [
        { label: "New orders", value: String(await Order.countDocuments({ status: "pending" })), detail: "Awaiting confirmation" },
        { label: "In production", value: String(processing), detail: "Currently in production" },
        { label: "Orders", value: String(await Order.countDocuments()), detail: "All time" },
        { label: "Total order value", value: money(financials.totalValue), detail: "All orders, including adjustments, cancelled and test orders" },
        { label: "Payment applied to orders", value: money(financials.paidValue), detail: `Overpayments excluded: ${money(financials.creditValue)}` },
        { label: "Pending payment value", value: money(financials.pendingValue), detail: "Remaining balances across all orders" },
        { label: "Refunds recorded", value: money(financials.refundValue), detail: "Money returned separately, after correcting any reversed records" },
      ],
      orders: orders.map((order) => ({ id: order.orderId, customer: order.customer.name, item: order.items[0]?.name || "Order", status: order.status, total: `LKR ${(orderFinancials(order).totalMinor / 100).toLocaleString("en-LK")}` })),
      fulfilment: { count: processing, detail: "Orders currently in production." },
    });
  } catch {
    return NextResponse.json({ message: "The dashboard is unavailable." }, { status: 503 });
  }
}
