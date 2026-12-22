"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./TrackOrder.module.css";
import { formatDeliveryWindow } from "@/lib/delivery-dates";
import { cloudinaryImageDelivery } from "@/lib/cloudinary-image";
import { site } from "@/lib/site";

const stages = {
  delivery: [
    ["confirmed", "Confirmed"],
    ["processing", "Preparing"],
    ["shipped", "On its way"],
    ["delivered", "Delivered"],
  ],
  pickup: [
    ["confirmed", "Confirmed"],
    ["processing", "Preparing"],
    ["shipped", "Ready to collect"],
    ["delivered", "Collected"],
  ],
};

const stageDescription = (stage, fulfilment, reached) => {
  const pickup = fulfilment === "pickup";
  const descriptions = {
    confirmed: reached
      ? "Your order is confirmed. We have the details needed to begin."
      : "Your order will appear here once we confirm it.",
    processing: reached
      ? "We are preparing your pieces and checking the order details before the next handoff."
      : "Next, we will prepare your pieces and check the order details.",
    shipped: pickup
      ? reached
        ? "Your order is ready and waiting for you to collect it."
        : "We will let you know when your order is ready to collect."
      : reached
        ? "Your order has left us and is making its way to you."
        : "We will update this step when your order is on its way.",
    delivered: pickup
      ? reached
        ? "Your order has been collected. Thank you for shopping with us."
        : "The final step will appear once your order has been collected."
      : reached
        ? "Your order has been delivered. Thank you for shopping with us."
        : "The final step will appear once your order has been delivered.",
  };
  return descriptions[stage];
};

const stageContext = (stage, order) => {
  if (stage === "confirmed" && order.paymentStatus) {
    const payment =
      order.paymentStatus === "paid"
        ? "Payment received"
        : order.paymentStatus === "unpaid"
          ? "Payment is pending"
          : `Payment status: ${order.paymentStatus}`;
    return `${payment} for ${money(order.totalMinor, order.currency)}.`;
  }

  if (stage === "processing" && order.items?.length) {
    const items = order.items
      .map((item) => `${item.quantity} × ${item.name}`)
      .join(", ");
    return `${order.items.length} ${order.items.length === 1 ? "product" : "products"}: ${items}.`;
  }

  if (stage === "shipped") {
    if (order.fulfilment === "pickup") {
      return order.feeMinor === 0
        ? "Collection is free. We’ll keep your order ready for pickup."
        : "We’ll keep your order ready for pickup.";
    }
    return order.deliveryEstimate
      ? `Delivery estimate: ${formatDeliveryWindow(order.deliveryEstimate)}.`
      : "We’ll share delivery updates here as they become available.";
  }

  if (stage === "delivered") {
    return `Order ${order.reference} is complete. Contact us if anything looks wrong.`;
  }

  return null;
};

const dateLabel = (date) =>
  new Date(date).toLocaleDateString("en-LK", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const money = (minor, currency) =>
  Number.isFinite(minor)
    ? new Intl.NumberFormat("en-LK", {
        style: "currency",
        currency: currency || "LKR",
        currencyDisplay: "code",
      }).format(minor / 100)
    : "—";

export default function TrackOrder() {
  const [input, setInput] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) fetchOrder(id);
  }, []);

  async function fetchOrder(id) {
    setInput(id.trim().toUpperCase());
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const response = await fetch(
        `/api/track-order?id=${encodeURIComponent(id.trim())}`,
        { cache: "no-store" },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "We couldn't find that order.");
      setOrder(data.order);
    } catch (issue) {
      setError(issue.message);
    } finally {
      setLoading(false);
    }
  }

  function lookUp(event) {
    event.preventDefault();
    fetchOrder(input);
  }

  const steps = stages[order?.fulfilment] || stages.delivery;
  const active =
    order?.status === "pending"
      ? 0
      : steps.findIndex(([key]) => key === order?.status);
  const current =
    order?.status === "cancelled"
      ? "Order cancelled"
      : steps[Math.max(active, 0)][1];

  return (
    <main className="min-h-screen bg-[#fcfbfa] px-3 pb-24 pt-20 font-montreal text-black sm:px-6 md:pt-24">
      <div className="mx-auto max-w-[760px]">
        <header className="flex flex-col items-center text-center">
          <h1 className="font-montreal text-[32px] font-medium leading-[1.1] tracking-[-0.025em] md:text-[48px]">
            Where is my order?
          </h1>
          <p className="mt-4 max-w-[44ch] font-montreal text-[16px] leading-relaxed text-black md:text-[17px]">
            A clear view of what’s happening with your order, from confirmation to delivery or collection.
          </p>
          <Link href="/contact" className="mt-3 text-[15px] text-black underline underline-offset-4">
            Need help?
          </Link>
        </header>

        <form onSubmit={lookUp} className="mx-auto mt-10 max-w-[580px]">
          <label htmlFor="tracking-id" className="mb-2 ml-5 block text-[14px] font-medium">
            Tracking ID
          </label>
          <div className="flex min-h-[60px] items-center gap-2 rounded-full border border-[#d8d5d0] bg-white p-1.5 focus-within:border-ink">
            <input
              id="tracking-id"
              autoComplete="off"
              spellCheck="false"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="CPTRK-…"
              required
              maxLength={38}
              className="h-12 min-w-0 flex-1 bg-transparent px-4 py-2 text-[16px] text-black outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="h-12 shrink-0 rounded-full bg-[#776b5d] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#62584d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
            >
              {loading ? "Searching…" : "Track order"}
            </button>
          </div>
        </form>
        {error && (
          <p role="alert" className="mt-3 text-center text-[14px] text-black">
            {error}
          </p>
        )}
        {!order && !loading && !error && (
          <p className="mt-3 text-center text-[14px] text-black">
            One tracking ID covers every product in your order.
          </p>
        )}

        {order && (
          <section
            key={`${order.trackingId}-${order.status}`}
            aria-label={`Order ${order.reference}`}
            className="mt-12 grid gap-3 text-left"
          >
            <div className="rounded-2xl bg-[#f8e9df] p-4 text-black sm:p-8">
              <p className="text-[14px] text-black">
                <span>Order {order.reference}</span>{" "}
                <span aria-hidden="true">·</span>{" "}
                <span className="block sm:inline">Placed {dateLabel(order.placedAt)}</span>
              </p>
              <h2 className="mt-3 text-[30px] font-medium leading-tight tracking-[-0.02em] text-black sm:text-[36px]">
                {current}
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-black">
                {order.status === "delivered"
                  ? order.fulfilment === "pickup"
                    ? "Your order has been collected. Thank you for shopping with us."
                    : "Your order has been delivered. Thank you for shopping with us."
                  : order.status === "cancelled"
                    ? "This order has been cancelled. Please contact us if you need help."
                    : order.status === "shipped"
                      ? order.fulfilment === "pickup"
                        ? "Your order is ready and waiting for you to collect it."
                        : "Your order has left us and is making its way to you."
                      : order.status === "confirmed"
                        ? "Your order is confirmed. We’ll begin preparing it and update you as it moves forward."
                        : order.status === "processing"
                          ? "We’re preparing your order. We’ll update this page when it’s ready for the next step."
                          : "We’ll update these steps as your order moves forward."}
              </p>
              {order.sandbox && (
                <p className="mt-3 text-[13px] text-black">
                  Sandbox order · no real delivery will take place.
                </p>
              )}
              {order.deliveryEstimate && order.status !== "delivered" && (
                <p className="mt-3 text-[13px] text-black">
                  {order.deliveryEstimate.preorder ? "" : "Estimated arrival: "}
                  <span className="font-medium">{formatDeliveryWindow(order.deliveryEstimate)}</span>
                </p>
              )}
              {order.status !== "cancelled" && (
                <ol aria-label="Order progress" className="mt-7 grid grid-cols-4 gap-1 text-center text-[10px] font-medium leading-tight sm:text-[13px]">
                  {steps.map(([key, title], index) => {
                    return (
                      <li key={key} className="relative pt-5">
                        <span className={`absolute left-0 right-0 top-0 h-[5px] ${index <= active ? "bg-[#d9630b]" : "bg-[#decfc4]"}`} />
                        <span className="whitespace-nowrap text-black sm:hidden">{title === "Ready to collect" ? "Ready" : title}</span>
                        <span className="hidden whitespace-nowrap text-black sm:inline">{title}</span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="rounded-2xl bg-[#f1f0ef] p-4 text-black sm:p-8">
              <h3 className="mb-6 text-[18px] font-medium">Order history</h3>
              {order.status === "cancelled" ? (
                <p className="text-[14px] leading-relaxed text-black">
                  <Link href="/contact" className="underline underline-offset-4">Contact us</Link> if you need help with this order.
                </p>
              ) : (
                <ol className={styles.timeline}>
                  {steps.map(([key, title], index) => {
                    const reached = index <= active;
                    const recorded = order.history.find((item) => item.status === key);
                    const date = key === "confirmed" ? order.confirmedAt : recorded?.at;
                    return (
                      <li key={key} className={styles.step}>
                        {index < steps.length - 1 && (
                          <span
                            aria-hidden="true"
                            className={`${styles.connector} ${index < active ? styles.reachedConnector : styles.upcomingConnector}`}
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`${styles.stepNumber} ${index <= active ? styles.reachedStep : styles.upcomingStep}`}
                        />
                        <div className={styles.stepCopy}>
                          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <h4 className="text-[16px] font-bold text-black">{title}</h4>
                            <time className="text-[13px] text-black">{date ? dateLabel(date) : "Not yet"}</time>
                          </div>
                          <p className="mt-2 max-w-[500px] text-[14px] leading-relaxed text-black">
                            {stageDescription(key, order.fulfilment, reached)}
                          </p>
                          {stageContext(key, order) && (
                            <p className="mt-2 max-w-[500px] text-[14px] leading-relaxed text-black">
                              {stageContext(key, order)}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="rounded-2xl bg-[#f1f0ef] p-4 text-black sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[18px] font-medium">Your items</h3>
                <p className="text-[13px] text-black">{order.items.length} {order.items.length === 1 ? "product" : "products"}</p>
              </div>
              <div className="mt-3">
                {order.items.map((item, index) => {
                  const itemImage = item.image ? cloudinaryImageDelivery(item.image, 320) : null;
                  return (
                    <article key={index} className="flex gap-4 border-b border-[#e8e5e1] py-4">
                      <div className="relative h-[104px] w-[88px] shrink-0 overflow-hidden rounded-lg bg-[#f3f0ed]">
                        {itemImage ? (
                          <Image src={itemImage} alt="" fill unoptimized={itemImage !== item.image} sizes="88px" className="object-cover" />
                        ) : <span className="grid h-full place-items-center px-1 text-center text-[11px]">Colour Press</span>}
                      </div>
                      <div className="min-w-0 flex-1 text-[14px] leading-relaxed">
                        <h4 className="font-medium">{item.name}</h4>
                        {item.details?.filter((detail) => detail && typeof detail === "object" && detail.label && detail.value).map((detail, detailIndex) => (
                          <p key={`${detail.label}-${detailIndex}`} className="mt-1 text-[13px] text-black">
                            <span className="font-medium">{detail.label}:</span> {detail.value}
                          </p>
                        ))}
                        <p className="mt-1 text-[13px] text-black">Quantity: {item.quantity}</p>
                        <p className="mt-2">{money(item.lineMinor, order.currency)}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
              <dl className="mt-5 space-y-2 text-[14px]">
                {Number.isFinite(order.subtotalMinor) && <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd>{money(order.subtotalMinor, order.currency)}</dd></div>}
                {Number.isFinite(order.subtotalMinor) && (order.totalMinor - order.subtotalMinor - (order.feeMinor || 0) + (order.discountMinor || 0) + (order.bulkDiscountMinor || 0)) > 0 && (
                  <div className="flex justify-between gap-4"><dt>Order extras</dt><dd>{money(order.totalMinor - order.subtotalMinor - (order.feeMinor || 0) + (order.discountMinor || 0) + (order.bulkDiscountMinor || 0), order.currency)}</dd></div>
                )}
                {order.coupon && <div className="flex justify-between gap-4 text-green-800"><dt>Promo code ({order.coupon.code})</dt><dd>−{money(order.discountMinor || order.coupon.discountAmountMinor, order.currency)}</dd></div>}
                {order.bulkDiscountMinor > 0 && <div className="flex justify-between gap-4 text-green-800"><dt>10% quantity discount</dt><dd>−{money(order.bulkDiscountMinor, order.currency)}</dd></div>}
                {Number.isFinite(order.feeMinor) && <div className="flex justify-between gap-4"><dt>{order.fulfilment === "pickup" ? "Collection" : "Delivery fee"}</dt><dd>{order.feeMinor === 0 ? "Free" : money(order.feeMinor, order.currency)}</dd></div>}
                <div className="flex justify-between gap-4 border-t border-[#d6d3d0] pt-3 font-medium"><dt>Total</dt><dd>{money(order.totalMinor, order.currency)}</dd></div>
                {order.paymentStatus && <div className="flex justify-between gap-4"><dt>Payment</dt><dd>{order.paymentStatus === "paid" ? "Received" : order.paymentStatus === "unpaid" ? "Pending" : order.paymentStatus}</dd></div>}
              </dl>
            </div>
          </section>
        )}
        {order && (
          <p className="mt-6 text-center text-[14px] text-black">
            Questions about this order?{" "}
            <a href={`tel:${site.contact.phone.replaceAll(" ", "")}`} className="underline underline-offset-2">{site.contact.phone}</a>
            {" or "}
            <a href={`mailto:${site.contact.email}`} className="underline underline-offset-2">{site.contact.email}</a>
          </p>
        )}
      </div>
    </main>
  );
}
