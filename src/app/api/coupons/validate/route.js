import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { priceCheckout } from "@/lib/checkout-pricing";
import { validateCouponQuoteInput } from "@/lib/checkout-validation";
import { CheckoutError } from "@/lib/payment-core";
import {
  requireBrowserOrigin,
  requireOwner,
  readCheckoutJson,
  limitCheckout,
  requestNetwork,
} from "@/lib/checkout-security";
import { WHATSAPP_ONLY_CHECKOUT } from "@/config/ordering";

const json = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request) {
  try {
    requireBrowserOrigin(request);
    const owner = requireOwner(request);
    await limitCheckout(`coupon-owner:${owner}`, 20, 600);
    await limitCheckout(`coupon-network:${requestNetwork(request)}`, 100, 600);
    const body = validateCouponQuoteInput(await readCheckoutJson(request));
    if (!body.couponCode) throw new CheckoutError("Enter a promo code.");
    await connectDB();
    const quote = await priceCheckout(body, owner, {
      allowPricingReview: WHATSAPP_ONLY_CHECKOUT,
    });
    const coupon = quote.coupon
      ? {
          code: quote.coupon.code,
          discountType: quote.coupon.discountType,
          discountValue: quote.coupon.discountValue,
          discountAmountMinor: quote.coupon.discountAmountMinor,
        }
      : null;
    return json({
      coupon,
      subtotalMinor: quote.subtotalMinor,
      feeMinor: quote.feeMinor,
      orderAddOns: quote.orderAddOns,
      totalMinor: quote.totalMinor,
      discountMinor: quote.discountMinor,
    });
  } catch (error) {
    return json(
      {
        message:
          error instanceof CheckoutError
            ? error.message
            : "Unable to check this promo code. Please retry.",
      },
      error.status || 503,
    );
  }
}
