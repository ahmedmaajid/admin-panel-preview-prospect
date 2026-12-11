import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Order from "@/models/Order";
import { limitCheckout, requestNetwork } from "@/lib/checkout-security";

const response = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request) {
  try {
    const token = request.nextUrl.searchParams.get("id")?.trim().toUpperCase();
    if (!/^CPTRK-[A-F0-9]{32}$/.test(token || "")) return response({ message: "We couldn't find an order for that tracking ID." }, 404);
    try {
      await limitCheckout(`track:${requestNetwork(request)}`, 30, 600);
    } catch (error) {
      if (error.status === 429 || process.env.NODE_ENV === "production") throw error;
      // Local development can continue when the remote limiter is unreachable.
      // Production lookups still fail closed.
    }
    await connectDB();
    // WhatsApp orders receive their ID at submission; PayHere orders after
    // verified capture. Both remain trackable after cancellation or refund.
    const order = await Order.findOne({ trackingId: token })
      .select("orderReference orderId trackingId trackingActivatedAt status statusEvents createdAt fulfilment.type deliveryEstimate items.name items.quantity items.image items.unitMinor items.lineMinor items.layout.label items.coverType items.binding items.bindingLabel items.spiralColour items.spiralColourLabel items.innerPages.label items.cover.name items.colour.name items.personalisation.text items.personalisation.foil items.addOns.name items.optionSelections subtotalMinor totalMinor feeMinor discountMinor bulkDiscountMinor coupon orderAddOns currency paymentMode paymentStatus")
      .lean();
    if (!order) return response({ message: "We couldn't find an order for that tracking ID." }, 404);
    return response({ order: {
      reference: order.orderReference || order.orderId,
      trackingId: order.trackingId,
      status: order.status,
      paymentStatus: order.paymentStatus,
      placedAt: order.createdAt,
      confirmedAt: order.trackingActivatedAt,
      fulfilment: order.fulfilment?.type,
      currency: order.currency || "LKR",
      totalMinor: order.totalMinor,
      subtotalMinor: order.subtotalMinor,
      feeMinor: order.feeMinor,
      discountMinor: order.discountMinor || 0,
      bulkDiscountMinor: order.bulkDiscountMinor || 0,
      coupon: order.coupon || null,
      orderAddOns: order.orderAddOns || [],
      deliveryEstimate: order.deliveryEstimate || null,
      items: order.items.map(({ name, quantity, image, unitMinor, lineMinor, layout, coverType, binding, bindingLabel, spiralColour, spiralColourLabel, innerPages, cover, colour, personalisation, addOns, optionSelections }) => ({
        name,
        quantity,
        image: typeof image === "string" && (/^\/(?!\/)/.test(image) || /^https:\/\/(?:res\.cloudinary\.com|images\.pexels\.com)\//.test(image)) ? image : null,
        unitMinor,
        lineMinor,
        details: [
          layout?.label && !name?.toLowerCase().replace(/&/g, "and").includes(layout.label.toLowerCase()) && { label: "Layout", value: layout.label },
          coverType && { label: "Cover type", value: coverType === "hardcover" ? "Hardcover" : "Softcover" },
          cover?.name && { label: "Cover", value: cover.name },
          binding && { label: "Binding", value: bindingLabel || (binding === "hardbound" ? "Hardbound" : binding === "spiral" ? "Spiral" : binding) },
          spiralColour && { label: "Spiral colour", value: spiralColourLabel || spiralColour },
          innerPages?.label && { label: "Pages", value: innerPages.label },
          ...(optionSelections || []).map((group) => ({ label: group.groupName, value: (group.choices || []).map((choice) => choice.name).join(", ") })),
          colour?.name && { label: "Colour", value: colour.name },
          personalisation?.text && { label: "Personalisation", value: personalisation.text },
          personalisation?.foil && { label: "Foil", value: personalisation.foil },
          ...(addOns || []).map(({ name: addonName }) => addonName && { label: "Extra", value: addonName }),
        ].filter(Boolean),
      })),
      history: (order.statusEvents || []).map(({ to, at }) => ({ status: to, at })),
      sandbox: order.paymentMode === "sandbox",
    } });
  } catch (error) {
    return response({ message: error.status === 429 ? "Too many searches. Please try again later." : "Tracking is temporarily unavailable." }, error.status || 503);
  }
}
