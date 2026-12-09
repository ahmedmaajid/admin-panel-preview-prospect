// "use client";

// import Image from "next/image";
// import Link from "next/link";
// import { useEffect, useState } from "react";
// import styles from "./TrackOrder.module.css";

// const stages = {
//   delivery: [
//     ["confirmed", "Confirmed"],
//     ["processing", "Preparing"],
//     ["shipped", "On its way"],
//     ["delivered", "Delivered"],
//   ],
//   pickup: [
//     ["confirmed", "Confirmed"],
//     ["processing", "Preparing"],
//     ["shipped", "Ready to collect"],
//     ["delivered", "Collected"],
//   ],
// };

// const dateLabel = (date) =>
//   new Date(date).toLocaleDateString("en-LK", {
//     day: "numeric",
//     month: "long",
//     year: "numeric",
//   });
// const money = (minor, currency) =>
//   Number.isFinite(minor)
//     ? new Intl.NumberFormat("en-LK", {
//         style: "currency",
//         currency: currency || "LKR",
//         currencyDisplay: "code",
//       }).format(minor / 100)
//     : "—";

// export default function TrackOrder() {
//   const [input, setInput] = useState("");
//   const [order, setOrder] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     const id = new URLSearchParams(window.location.search).get("id");
//     if (id) fetchOrder(id);
//   }, []);

//   async function fetchOrder(id) {
//     setLoading(true);
//     setError("");
//     setOrder(null);
//     try {
//       const response = await fetch(
//         `/api/track-order?id=${encodeURIComponent(id.trim())}`,
//         { cache: "no-store" },
//       );
//       const data = await response.json();
//       if (!response.ok)
//         throw new Error(data.message || "We couldn't find that order.");
//       setInput(id.trim().toUpperCase());
//       setOrder(data.order);
//     } catch (issue) {
//       setError(issue.message);
//     } finally {
//       setLoading(false);
//     }
//   }

//   function lookUp(event) {
//     event.preventDefault();
//     fetchOrder(input);
//   }

//   const steps = stages[order?.fulfilment] || stages.delivery;
//   const active =
//     order?.status === "pending"
//       ? 0
//       : steps.findIndex(([key]) => key === order?.status);
//   const current =
//     order?.status === "cancelled"
//       ? "Order cancelled"
//       : steps[Math.max(active, 0)][1];

//   return (
//     <main className="min-h-screen bg-white px-pad pb-28 pt-24 font-montreal text-ink md:pt-28">
//       <div className="mx-auto max-w-[1160px]">
//         <header className={styles.typeArt}>
//           <h1 className={styles.backdropType}>TRACK YOUR ORDER</h1>
//           <div className={styles.typeArtContent}>
//             <svg
//               aria-hidden="true"
//               className={styles.barcode}
//               viewBox="0 0 52 12"
//               fill="currentColor"
//             >
//               <path d="M0 0h2v12H0zm4 0h1v12H4zm3 0h3v12H7zm5 0h1v12h-1zm3 0h2v12h-2zm4 0h1v12h-1zm3 0h3v12h-3zm5 0h1v12h-1zm3 0h2v12h-2zm4 0h1v12h-1zm3 0h3v12h-3zm5 0h1v12h-1zm3 0h2v12h-2zm4 0h3v12h-3z" />
//             </svg>
//             <p className={styles.artNote}>
//               A clear view of what’s happening with your order, from
//               confirmation to delivery or collection.
//             </p>
//           </div>
//           <h1 className="">Where is my order?</h1>
//         </header>
//         <form onSubmit={lookUp} className="mt-7 max-w-[580px] md:mt-10">
//           <label
//             htmlFor="tracking-id"
//             className="mb-2 block font-montreal text-[13px] font-medium"
//           >
//             Tracking ID
//           </label>
//           <div className="flex min-h-12 items-center rounded-full border border-[#dedbd6] bg-white p-1 focus-within:ring-2 focus-within:ring-[#8c7564]/35">
//             <input
//               id="tracking-id"
//               autoComplete="off"
//               spellCheck="false"
//               value={input}
//               onChange={(event) => setInput(event.target.value)}
//               placeholder="CPTRK-…"
//               required
//               maxLength={38}
//               className="min-w-0 flex-1 bg-transparent px-3 py-2 font-montreal text-[14px] text-ink outline-none"
//             />
//             <button
//               type="submit"
//               disabled={loading}
//               className="min-h-10 shrink-0 rounded-full bg-ink px-4 font-montreal text-[13px] text-white transition-colors hover:bg-mid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
//             >
//               {loading ? "Searching…" : "Track order"}
//             </button>
//           </div>
//         </form>
//         {error && (
//           <p role="alert" className="mt-3 text-[13px] text-ink">
//             {error}
//           </p>
//         )}
//         {!order && !loading && !error && (
//           <p className="mt-3 text-[13px] text-[#77716b]">
//             One tracking ID covers every product in your order.
//           </p>
//         )}

//         {order && (
//           <div
//             key={`${order.trackingId}-${order.status}`}
//             className={`${styles.blockEnter} mt-16`}
//           >
//             <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hair pb-7">
//               <div>
//                 <p className="text-[12px] text-[#77716b]">
//                   Placed {dateLabel(order.placedAt)}
//                 </p>
//                 <h2 className="mt-2 text-[26px] font-normal md:text-[30px]">
//                   Order {order.reference}
//                 </h2>
//               </div>
//               <p className="text-[13px] text-[#77716b]">
//                 {order.fulfilment === "pickup" ? "Collection" : "Delivery"}
//               </p>
//             </div>
//             {order.sandbox && (
//               <p className="mt-4 text-[12px] text-[#77716b]">
//                 Sandbox order · no real delivery will take place.
//               </p>
//             )}
//             <div className="grid gap-14 pt-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)] lg:gap-x-24">
//               <section aria-label="Order progress">
//                 <p className="text-[12px] text-[#77716b]">Current status</p>
//                 <h3 className="mt-2 text-[23px] font-normal md:text-[27px]">
//                   {current}
//                 </h3>
//                 <p className="mt-3 max-w-[360px] text-[13px] leading-relaxed text-[#77716b]">
//                   {order.status === "delivered"
//                     ? order.fulfilment === "pickup"
//                       ? "Your order has been collected."
//                       : "Your order has been delivered."
//                     : order.status === "cancelled"
//                       ? "This order has been cancelled."
//                       : order.status === "shipped"
//                         ? order.fulfilment === "pickup"
//                           ? "Your order is ready to collect."
//                           : "Your order is on its way."
//                         : "We’ll update these steps as your order moves forward."}
//                 </p>
//                 {order.status === "cancelled" ? (
//                   <p className="mt-8 border-t border-hair pt-5 text-[14px]">
//                     <Link
//                       href="/contact"
//                       className="underline underline-offset-4"
//                     >
//                       Contact us
//                     </Link>{" "}
//                     if you need help.
//                   </p>
//                 ) : (
//                   <ol className={styles.timeline}>
//                     {steps.map(([key, title], index) => {
//                       const reached = index <= active;
//                       const now = index === active;
//                       const recorded = order.history.find(
//                         (item) => item.status === key,
//                       );
//                       const date =
//                         key === "confirmed" ? order.confirmedAt : recorded?.at;
//                       return (
//                         <li key={key} className={styles.step}>
//                           {index < steps.length - 1 && (
//                             <span
//                               aria-hidden="true"
//                               className={styles.connector}
//                             >
//                               {index < active && (
//                                 <span
//                                   className={styles.completeLine}
//                                   style={{
//                                     "--line-delay": `${480 + index * 700}ms`,
//                                   }}
//                                 />
//                               )}
//                             </span>
//                           )}
//                           <span
//                             aria-hidden="true"
//                             className={`${styles.stepNumber} ${reached ? styles.completeNumber : ""}`}
//                             style={{ "--step-delay": `${200 + index * 700}ms` }}
//                           >
//                             {index + 1}
//                           </span>
//                           <div
//                             className={`${reached ? styles.reachedCopy : ""} ${styles.stepCopy}`}
//                             style={{ "--step-delay": `${200 + index * 700}ms` }}
//                           >
//                             <h3
//                               className={`font-montreal text-[14px] font-medium ${now ? "text-brand-teal-dark" : "text-ink"}`}
//                             >
//                               {title}
//                             </h3>
//                             <p className="mt-1 text-[12px] text-[#77716b]">
//                               {date ? dateLabel(date) : "Not yet"}
//                             </p>
//                           </div>
//                         </li>
//                       );
//                     })}
//                   </ol>
//                 )}
//               </section>

//               <section
//                 aria-label="Ordered products"
//                 className="lg:border-l lg:border-hair lg:pl-12"
//               >
//                 <h2 className="text-[20px] font-normal">Order #{order.reference}</h2>
//                 <div className="mt-4">
//                   {order.items.map((item, index) => (
//                     <article
//                       key={index}
//                       className="flex gap-5 border-b border-hair py-3.5 sm:gap-10"
//                     >
//                       <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-tint">
//                         {item.image ? (
//                           <Image
//                             src={item.image}
//                             alt=""
//                             fill
//                             sizes="80px"
//                             className="object-cover"
//                           />
//                         ) : (
//                           <span className="grid h-full place-items-center px-1 text-center text-[11px]">
//                             Colour Press
//                           </span>
//                         )}
//                       </div>
//                       <div className="min-w-0 flex-1 text-[14px] leading-[1.45]">
//                         <h3 className="font-normal">
//                           {item.name}
//                         </h3>
//                         {item.details?.map((detail, detailIndex) => <p key={`${detail}-${detailIndex}`}>{detail}</p>)}
//                         {item.quantity > 1 && <p>Quantity: {item.quantity}</p>}
//                         <p className="mt-2 text-[#666]">
//                           {money(item.lineMinor, order.currency)}
//                         </p>
//                       </div>
//                     </article>
//                   ))}
//                 </div>
//                 <dl className="mt-5 space-y-1 text-[14px] leading-[1.45]">
//                   {Number.isFinite(order.subtotalMinor) && (
//                     <div className="flex justify-between gap-4">
//                       <dt>Subtotal</dt>
//                       <dd>{money(order.subtotalMinor, order.currency)}</dd>
//                     </div>
//                   )}
//                   {Number.isFinite(order.subtotalMinor) &&
//                     order.totalMinor -
//                       order.subtotalMinor -
//                       (order.feeMinor || 0) >
//                       0 && (
//                       <div className="flex justify-between gap-4">
//                         <dt>Order extras</dt>
//                         <dd>
//                           {money(
//                             order.totalMinor -
//                               order.subtotalMinor -
//                               (order.feeMinor || 0),
//                             order.currency,
//                           )}
//                         </dd>
//                       </div>
//                     )}
//                   {Number.isFinite(order.feeMinor) && (
//                     <div className="flex justify-between gap-4">
//                       <dt>
//                         {order.fulfilment === "pickup"
//                           ? "Collection"
//                           : "Delivery fee"}
//                       </dt>
//                       <dd>
//                         {order.feeMinor === 0
//                           ? "Free"
//                           : money(order.feeMinor, order.currency)}
//                       </dd>
//                     </div>
//                   )}
//                   <div className="flex justify-between gap-4">
//                     <dt>Total</dt>
//                     <dd>{money(order.totalMinor, order.currency)}</dd>
//                   </div>
//                 </dl>
//               </section>
//             </div>
//           </div>
//         )}
//       </div>
//     </main>
//   );
// }

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./TrackOrder.module.css";
import { formatDeliveryWindow } from "@/lib/delivery-dates";
import { editorialMedia, plannerImage, videoPoster } from "@/config/editorial-media";
import { cloudinaryImageDelivery } from "@/lib/cloudinary-image";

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
    <main className="min-h-screen bg-white px-pad pb-28 pt-24 font-montreal text-ink md:pt-28">
      <div className="mx-auto max-w-[1160px]">
        {/* Hero: centered image pair, small title, short note, quiet link */}
        <header className="flex flex-col items-center text-center">
          <div
            aria-hidden="true"
            className="grid w-full max-w-[760px] grid-cols-2"
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-tint">
              <Image
                src={plannerImage(900)}
                alt=""
                fill
                unoptimized
                loading="eager"
                fetchPriority="high"
                sizes="(min-width: 768px) 380px, 50vw"
                className="object-cover object-center"
              />
            </div>
            <div className="relative aspect-[4/5] overflow-hidden bg-tint">
              <Image
                src={videoPoster(editorialMedia.collection)}
                alt=""
                fill
                unoptimized
                loading="eager"
                fetchPriority="high"
                sizes="(min-width: 768px) 380px, 50vw"
                className="object-cover object-center"
              />
            </div>
          </div>

          <h1 className="mt-10 font-montreal text-[20px] font-normal md:text-[22px]">
            Where is my order?
          </h1>
          <p className="mt-3 max-w-[320px] font-montreal text-[14px] leading-relaxed text-[#77716b]">
            A clear view of what’s happening with your order, from confirmation
            to delivery or collection.
          </p>
          <Link
            href="/contact"
            className="mt-5 font-montreal text-[13px] underline underline-offset-4 transition-colors hover:text-mid"
          >
            Need help?
          </Link>
        </header>

        <form
          onSubmit={lookUp}
          className="mx-auto mt-12 max-w-[580px] md:mt-14"
        >
          <label
            htmlFor="tracking-id"
            className="mb-2 block font-montreal text-[13px] font-medium"
          >
            Tracking ID
          </label>
          <div className="flex min-h-12 items-center rounded-full border border-[#dedbd6] bg-white p-1 focus-within:ring-2 focus-within:ring-[#8c7564]/35">
            <input
              id="tracking-id"
              autoComplete="off"
              spellCheck="false"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="CPTRK-…"
              required
              maxLength={38}
              className="min-w-0 flex-1 bg-transparent px-3 py-2 font-montreal text-[14px] text-ink outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-10 shrink-0 rounded-full bg-ink px-4 font-montreal text-[13px] text-white transition-colors hover:bg-mid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
            >
              {loading ? "Searching…" : "Track order"}
            </button>
          </div>
        </form>
        {error && (
          <p role="alert" className="mt-3 text-center text-[13px] text-ink">
            {error}
          </p>
        )}
        {!order && !loading && !error && (
          <p className="mt-3 text-center text-[13px] text-[#77716b]">
            One tracking ID covers every product in your order.
          </p>
        )}

        {order && (
          <div
            key={`${order.trackingId}-${order.status}`}
            className={`${styles.blockEnter} mt-16 rounded-xl bg-[#f5f5f4] p-[6px]`}
          >
            <div className="flex flex-wrap items-end justify-between gap-4 rounded-md bg-white px-6 py-6 sm:px-7">
              <div>
                <p className="text-[13px] text-[#3d3d3b]">
                  Placed {dateLabel(order.placedAt)}
                </p>
                <h2 className="mt-2 text-[21px] font-normal md:text-[23px]">
                  Order {order.reference}
                </h2>
              </div>
              <p className="text-[13px] text-[#3d3d3b]">
                {order.fulfilment === "pickup" ? "Collection" : "Delivery"}
              </p>
            </div>
            {order.sandbox && (
              <p className="rounded-md bg-white px-6 py-3 text-[12px] text-[#3d3d3b] sm:px-7">
                Sandbox order · no real delivery will take place.
              </p>
            )}
            <div className="grid gap-[6px] pt-[6px] lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
              <section aria-label="Order progress" className="rounded-md bg-white px-6 py-7 sm:px-7">
                <p className="text-[13px] text-[#3d3d3b]">Current status</p>
                <h3 className="mt-2 text-[23px] font-normal md:text-[25px]">
                  {current}
                </h3>
                <p className="mt-3 max-w-[410px] text-[14px] leading-relaxed text-[#363635]">
                  {order.status === "delivered"
                    ? order.fulfilment === "pickup"
                      ? "Your order has been collected."
                      : "Your order has been delivered."
                    : order.status === "cancelled"
                      ? "This order has been cancelled."
                      : order.status === "shipped"
                        ? order.fulfilment === "pickup"
                          ? "Your order is ready to collect."
                          : "Your order is on its way."
                        : "We’ll update these steps as your order moves forward."}
                </p>
                {order.paymentStatus && <p className="mt-3 text-[13px] text-mid">Payment: {order.paymentStatus === "paid" ? "Received" : order.paymentStatus === "unpaid" ? "Pending payment" : order.paymentStatus}</p>}
                {order.deliveryEstimate && order.status !== "delivered" && <p className="mt-4 text-[13px] text-[#3d3d3b]">{order.deliveryEstimate.preorder ? "" : "Estimated arrival: "}<span className="font-medium">{formatDeliveryWindow(order.deliveryEstimate)}</span></p>}
                {order.status === "cancelled" ? (
                  <p className="mt-8 border-t border-hair pt-5 text-[14px]">
                    <Link
                      href="/contact"
                      className="underline underline-offset-4"
                    >
                      Contact us
                    </Link>{" "}
                    if you need help.
                  </p>
                ) : (
                  <ol className={styles.timeline}>
                    {steps.map(([key, title], index) => {
                      const reached = index <= active;
                      const now = index === active;
                      const recorded = order.history.find(
                        (item) => item.status === key,
                      );
                      const date =
                        key === "confirmed" ? order.confirmedAt : recorded?.at;
                      return (
                        <li key={key} className={styles.step}>
                          {index < steps.length - 1 && (
                            <span
                              aria-hidden="true"
                              className={styles.connector}
                            >
                              {index < active && (
                                <>
                                  <span
                                    className={styles.completeLine}
                                    style={{ "--line-delay": `${480 + index * 700}ms` }}
                                  />
                                  <span
                                    className={styles.travelSpark}
                                    style={{ "--line-delay": `${480 + index * 700}ms` }}
                                  />
                                </>
                              )}
                              {now && (
                                <>
                                  <span className={styles.activeLine} style={{ "--step-delay": `${200 + index * 700}ms` }} />
                                  <span className={styles.activeSpark} style={{ "--step-delay": `${200 + index * 700}ms` }} />
                                </>
                              )}
                            </span>
                          )}
                          <span
                            aria-hidden="true"
                            className={`${styles.stepNumber} ${reached ? styles.completeNumber : ""} ${now ? styles.currentNumber : ""}`}
                            style={{ "--step-delay": `${200 + index * 700}ms` }}
                          >
                            {index + 1}
                          </span>
                          <div
                            className={`${reached ? styles.reachedCopy : ""} ${styles.stepCopy}`}
                            style={{ "--step-delay": `${200 + index * 700}ms` }}
                          >
                            <h3
                              className={`font-montreal text-[16px] font-medium ${now ? "text-brand-teal-dark" : "text-ink"}`}
                            >
                              {title}
                            </h3>
                            <p className="mt-1 text-[13px] bg-gray-100 inline py-1 px-4 rounded-full text-[#4b4b49]">
                              {date ? dateLabel(date) : "Not yet"}
                            </p>
                            <p className="mt-2 max-w-[390px] text-[14px] leading-relaxed text-[#363635]">
                              {stageDescription(key, order.fulfilment, reached)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              <section
                aria-label="Ordered products"
                className="self-start rounded-md bg-white px-6 py-7 sm:px-7 lg:sticky lg:top-24"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[17px] font-medium">Your items</h2>
                  <p className="text-[13px] text-[#3d3d3b]">{order.items.length} {order.items.length === 1 ? "product" : "products"}</p>
                </div>
                <div className="mt-4">
                  {order.items.map((item, index) => (
                    <article
                      key={index}
                      className="flex gap-5 border-b border-hair py-3.5 sm:gap-10"
                    >
                      <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-tint">
                        {item.image ? (
                          <Image
                            src={cloudinaryImageDelivery(item.image, 320)}
                            alt=""
                            fill
                            unoptimized={cloudinaryImageDelivery(item.image, 320) !== item.image}
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="grid h-full place-items-center px-1 text-center text-[11px]">
                            Colour Press
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 text-[14px] leading-[1.45]">
                        <h3 className="font-normal">{item.name}</h3>
                        {item.details?.filter((detail) => detail && typeof detail === "object" && detail.label && detail.value).map((detail, detailIndex) => (
                          <p key={`${detail.label}-${detailIndex}`} className="mt-1 text-[13px] leading-snug text-[#444443]">
                            <span className="font-medium">{detail.label}:</span> {detail.value}
                          </p>
                        ))}
                        <p className="mt-1 text-[13px] text-[#444443]">Quantity: {item.quantity}</p>
                        <p className="mt-2 text-[#666]">
                          {money(item.lineMinor, order.currency)}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
                <dl className="mt-5 space-y-1 text-[14px] leading-[1.45]">
                  {Number.isFinite(order.subtotalMinor) && (
                    <div className="flex justify-between gap-4">
                      <dt>Subtotal</dt>
                      <dd>{money(order.subtotalMinor, order.currency)}</dd>
                    </div>
                  )}
                  {Number.isFinite(order.subtotalMinor) &&
                    (order.totalMinor - order.subtotalMinor - (order.feeMinor || 0) + (order.discountMinor || 0) + (order.bulkDiscountMinor || 0)) >
                      0 && (
                      <div className="flex justify-between gap-4">
                        <dt>Order extras</dt>
                        <dd>
                          {money(
                            order.totalMinor -
                              order.subtotalMinor -
                              (order.feeMinor || 0) + (order.discountMinor || 0) + (order.bulkDiscountMinor || 0),
                            order.currency,
                          )}
                        </dd>
                      </div>
                    )}
                  {order.coupon && <div className="flex justify-between gap-4 text-green-800"><dt>Promo code ({order.coupon.code})</dt><dd>−{money(order.discountMinor || order.coupon.discountAmountMinor, order.currency)}</dd></div>}
                  {order.bulkDiscountMinor > 0 && <div className="flex justify-between gap-4 text-green-800"><dt>10% quantity discount</dt><dd>−{money(order.bulkDiscountMinor, order.currency)}</dd></div>}
                  {Number.isFinite(order.feeMinor) && (
                    <div className="flex justify-between gap-4">
                      <dt>
                        {order.fulfilment === "pickup"
                          ? "Collection"
                          : "Delivery fee"}
                      </dt>
                      <dd>
                        {order.feeMinor === 0
                          ? "Free"
                          : money(order.feeMinor, order.currency)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt>Total</dt>
                    <dd>{money(order.totalMinor, order.currency)}</dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
