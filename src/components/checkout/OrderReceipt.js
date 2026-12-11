"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, Download, Share2 } from "lucide-react";
import { site } from "@/lib/site";
import { createReceiptPdf, receiptDate, receiptItemDetails, receiptMoney, receiptPayment, receiptShareText } from "@/lib/order-receipt";
import { formatDeliveryWindow } from "@/lib/delivery-dates";

export default function OrderReceipt({ order, orderId, ready, review = false, showStatusHeading = true }) {
  const displayReference = order?.orderReference || orderId;
  const [file, setFile] = useState(null);
  const [pdfError, setPdfError] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  useEffect(() => {
    if (!order) return;
    let active = true;
    createReceiptPdf(order).then((blob) => {
      if (active) setFile(new File([blob], `Colour-Press-${order.orderReference || order.orderId}.pdf`, { type: "application/pdf" }));
    }).catch(() => { if (active) setPdfError(true); });
    return () => { active = false; };
  }, [order]);

  const download = () => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Your receipt has been downloaded.");
  };
  const share = async () => {
    if (!file || !order || sharing) return;
    setSharing(true);
    setMessage("");
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Colour Press receipt ${displayReference}` });
      } else if (navigator.share) {
        await navigator.share({ title: `Colour Press receipt ${displayReference}`, text: receiptShareText(order) });
      } else {
        await navigator.clipboard.writeText(receiptShareText(order));
        setMessage("Receipt details copied. Paste them into the app you’d like to share with.");
      }
    } catch (error) {
      if (error.name !== "AbortError") setMessage("Sharing is unavailable here. Download the PDF and attach it in your preferred app.");
    } finally { setSharing(false); }
  };
  const copyId = async () => {
    try { await navigator.clipboard.writeText(displayReference); setCopyMessage("Copied"); }
    catch { setCopyMessage("Select the order ID to copy it."); }
  };
  const whatsapp = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(`Hi Colour Press, I have a question about order ${displayReference}.`)}`;
  const pending = !order || !["paid", "refunded"].includes(order.paymentStatus);
  const paid = order?.paymentStatus === "paid" && (!order.paymentReview || order.paymentReceived === true);
  const actionClass = "inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-45";

  return <main id="main" className="min-h-screen bg-[#f4f3f0] px-4 py-10 font-montreal tracking-normal text-[#222] sm:py-14">
    <div className="mx-auto max-w-[620px]">
      {showStatusHeading && <div className="mb-7 text-center">
        {paid && <svg viewBox="0 0 80 80" role="img" aria-label="Payment confirmed" className="mx-auto size-14 motion-safe:animate-[order-check-pop_420ms_ease-out_both]">
          <circle cx="40" cy="40" r="33" fill="#e8f2ea" stroke="#348254" strokeWidth="2" />
          <path d="m24 40 11 11 22-24" fill="none" stroke="#348254" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="motion-safe:[stroke-dasharray:48] motion-safe:[stroke-dashoffset:48] motion-safe:animate-[order-check-mark_420ms_250ms_ease-out_forwards]" />
        </svg>}
        <h1 className="mt-3 text-[28px] font-medium">{!ready ? "Checking your order…" : !order ? "Order details unavailable" : paid ? "Payment successful" : order.paymentReview ? "Your payment needs a review" : !pending ? "Thank you for your order." : review || order.paymentStatus === "unpaid" ? "Your order details" : ["failed", "cancelled"].includes(order.paymentStatus) ? "Payment was not completed" : "Waiting for payment confirmation"}</h1>
        <p className="mx-auto mt-2 max-w-[400px] text-[14px] leading-relaxed text-[#686868]">{paid && order.paymentReview ? "We’ve received your payment. Our team will check the order before fulfilment. Please don’t pay again." : pending ? "Your order details are saved below. Payment updates will appear on this page." : "Keep your receipt below for your records."}</p>
      </div>}

      <article aria-label="Order receipt" className="receipt-paper relative rounded-t-[8px] bg-white px-5 pb-8 pt-7 shadow-[0_4px_30px_#00000006] sm:px-9 sm:pt-9">
        <div className="text-center">
          <p className="text-[19px] font-medium">COLOUR PRESS</p>
          <p className="mt-1 text-[10px] text-[#888]">STATIONERY</p>
          <h2 className="mt-6 text-[20px] font-medium">Order receipt</h2>
          <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-[12px] ${pending ? "bg-[#f5f1e8] text-[#796239]" : "bg-[#eaf4ed] text-[#348254]"}`}>{receiptPayment(order)}</span>
        </div>
        <dl className="mt-7 space-y-2 border-y border-dashed border-[#dedcd6] py-5 text-[13px]">
          <div className="flex items-start justify-between gap-4"><dt className="shrink-0 text-[#777]">Order ID</dt><dd className="min-w-0 text-right"><div className="flex min-w-0 items-center justify-end gap-2"><span tabIndex={0} aria-label="Order ID, scroll horizontally to see the full ID" className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-[13px]">{displayReference || "Unavailable"}</span><button onClick={copyId} disabled={!orderId} type="button" aria-label="Copy order ID" title="Copy order ID" className="shrink-0 p-1 text-[#686868] hover:text-[#222] disabled:opacity-40"><Copy size={15} /></button></div><span role="status" aria-live="polite" className="block text-[12px] text-[#348254]">{copyMessage}</span></dd></div>
          <div className="flex justify-between gap-4"><dt className="text-[#777]">Date</dt><dd className="text-right">{order ? `${receiptDate(order.placedAt)} · LK` : "—"}</dd></div>
          {paid && order?.trackingId && <div className="flex items-start justify-between gap-4"><dt className="shrink-0 text-[#777]">Tracking ID</dt><dd className="min-w-0 break-all text-right"><Link href={`/track-order?id=${encodeURIComponent(order.trackingId)}`} className="underline underline-offset-2">{order.trackingId}</Link></dd></div>}
        </dl>

        {!ready ? <div aria-label="Loading receipt" className="mt-5 h-48 animate-pulse bg-[#f5f4f1]" /> : order ? <>
          <div className="grid gap-5 py-5 text-[13px] leading-relaxed sm:grid-cols-2">
            <section className="min-w-0"><h3 className="mb-1 text-[11px] uppercase text-[#888]">Customer</h3><p>{order.customer.name}</p>{order.customer.email && <p className="break-words text-[#686868]">{order.customer.email}</p>}<p className="text-[#686868]">{order.customer.phone}</p></section>
            <section><h3 className="mb-1 text-[11px] uppercase text-[#888]">{order.fulfilment.method === "pickup" ? "Collection" : "Deliver to"}</h3><p>{order.fulfilment.label}</p>{order.fulfilment.address && <p className="break-words text-[#686868]">{order.fulfilment.address}</p>}</section>
            {order.billingAddress && <section className="sm:col-span-2"><h3 className="mb-1 text-[11px] uppercase text-[#888]">Billing address</h3><p className="text-[#686868]">{order.billingAddress}</p></section>}
          </div>
          <div className="flex justify-between border-y border-dashed border-[#dedcd6] py-3 text-[11px] uppercase text-[#888]"><span>Items / Quantity</span><span>Amount</span></div>
          <ul className="divide-y divide-[#eeece7]">
            {order.items.map((item, index) => <li key={`${item.name}-${index}`} className="py-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3"><h3 className="text-[14px] leading-snug">{item.name}</h3><p className="whitespace-nowrap text-[13px] tabular-nums tracking-normal">{receiptMoney(item.lineTotal)}</p></div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#777]">{receiptItemDetails(item)}</p>
              <p className="mt-1 text-[12px] text-[#777]">Qty {item.quantity}{item.addOns?.length ? ` · ${item.addOns.map((addon) => addon.name).join(", ")}` : ""}</p>
              {item.personalisation?.text && <p className="mt-1 text-[12px] leading-relaxed text-[#777]">Personalisation: {[item.personalisation.text, item.personalisation.font, item.personalisation.placement, item.personalisation.letteringMethod === "debossing" ? "Debossing" : item.personalisation.letteringMethod === "gold-foil" ? "Gold Foil" : item.personalisation.foil].filter(Boolean).join(" · ")}</p>}
              {item.designFileName && <p className="mt-1 break-all text-[12px] text-[#777]">Your PDF: {item.designFileName}</p>}
              {item.note && <p className="mt-1 text-[12px] text-[#777]">{item.note}</p>}
            </li>)}
          </ul>
          <dl className="space-y-2.5 border-t border-dashed border-[#dedcd6] py-5 text-[13px]">
            <div className="flex justify-between gap-4"><dt className="text-[#777]">Items subtotal</dt><dd className="whitespace-nowrap tabular-nums tracking-normal">{receiptMoney(order.subtotal)}</dd></div>
            {order.bulkDiscountMinor > 0 && <div className="flex justify-between gap-4 text-green-800"><dt>10% quantity discount</dt><dd className="whitespace-nowrap tabular-nums tracking-normal">−{receiptMoney(order.bulkDiscountMinor / 100)}</dd></div>}
            {(order.orderAddons || []).map((addon) => <div key={addon.name} className="flex justify-between gap-4"><dt className="text-[#777]">{addon.name}</dt><dd className="whitespace-nowrap tabular-nums tracking-normal">{receiptMoney(addon.price)}</dd></div>)}
            <div className="flex justify-between gap-4"><dt className="text-[#777]">{order.fulfilment.method === "pickup" ? "Collection" : "Delivery"}</dt><dd className="whitespace-nowrap tabular-nums tracking-normal">{receiptMoney(order.fulfilmentFee)}</dd></div>
            <div className="flex justify-between gap-4 border-t border-[#eeece7] pt-4 text-[19px] font-medium"><dt>Total</dt><dd className="whitespace-nowrap tabular-nums tracking-normal">{receiptMoney(order.total)}</dd></div>
          </dl>
          {!paid && (pending || order.paymentReview) && <p className="text-[12px] leading-relaxed text-[#796239]">If your bank shows a charge, please contact us with this order ID before paying again. We’ll check it with PayHere.</p>}
          {(order.deliveryEstimate || order.estimate || order.giftMessage || order.note) && <div className="mt-5 space-y-2 border-t border-dashed border-[#dedcd6] pt-5 text-[12px] leading-relaxed text-[#777]">{order.deliveryEstimate && <p><span className="text-[#333]">Estimated arrival:</span> {formatDeliveryWindow(order.deliveryEstimate)}</p>}{!order.deliveryEstimate && order.estimate && <p><span className="text-[#333]">Estimated timeframe:</span> {order.estimate}</p>}{order.giftMessage && <p><span className="text-[#333]">Gift message:</span> {order.giftMessage}</p>}{order.note && <p><span className="text-[#333]">Order note:</span> {order.note}</p>}</div>}
        </> : <p className="py-6 text-[14px] leading-relaxed text-[#686868]">The receipt details aren’t available in this browser session. Keep your order ID and contact us for a copy.</p>}
        <div className="mt-6 border-t border-dashed border-[#dedcd6] pt-5 text-center text-[12px] leading-relaxed text-[#777]"><p>Made for your plans, ideas and everyday moments.</p><p className="mt-1">Thank you for choosing Colour Press.</p></div>
      </article>
      <div className="mt-7 flex justify-center gap-2">
        <button type="button" onClick={download} disabled={!file} className={`${actionClass} bg-[#222] text-white hover:bg-[#444]`}><Download size={14} />{order && !file && !pdfError ? "Preparing PDF…" : "Download receipt"}</button>
        <button type="button" onClick={share} disabled={!file || sharing} className={`${actionClass} border border-[#d7d4cd] hover:bg-white`}><Share2 size={14} />{sharing ? "Sharing…" : "Share"}</button>
      </div>
      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-center text-[12px] text-[#686868]">{pdfError ? "Could not prepare the PDF. Refresh this page to try again." : message}</p>
      <div className="mt-5 text-center text-[13px] leading-relaxed text-[#777]">
        <p>Questions about your order? Include your order ID.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2"><a href={whatsapp} target="_blank" rel="noopener noreferrer" className="text-[#333] underline underline-offset-4">WhatsApp us</a><a href={`mailto:${site.contact.email}?subject=${encodeURIComponent(`Order ${displayReference}`)}`} className="text-[#333] underline underline-offset-4">{site.contact.email}</a></div>
        <Link href="/shop" className="mt-6 inline-block text-[#333] underline underline-offset-4">Continue shopping</Link>
      </div>
    </div>
  </main>;
}
