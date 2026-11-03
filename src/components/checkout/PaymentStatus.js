"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Script from "next/script";
import OrderReceipt from "./OrderReceipt";
import { receiptMoney } from "@/lib/order-receipt";
import { openPayHere } from "@/lib/payhere-browser";
import { paymentRecovery } from "@/lib/payment-recovery";
import { site } from "@/lib/site";
import { BAG_NOTE_KEY, clearSubmittedNotes } from "@/lib/order-notes";

async function clearPurchasedBag(orderId) {
  const clear = () => {
    try {
      const context = JSON.parse(sessionStorage.getItem(`cp-checkout-bag:${orderId}`) || "null");
      if (!context) return;
      if (context.buyNow) {
        const current = JSON.parse(sessionStorage.getItem("cp-buy-now") || "[]");
        if (current.every((item) => context.lines.some((line) => line.key === item.key && JSON.stringify(line.config) === JSON.stringify(item.config)))) sessionStorage.removeItem("cp-buy-now");
      } else if (context.lines && !localStorage.getItem(`cp-cleared-order:${orderId}`)) {
        // Web Locks serialise cart updates across tabs. The fallback marker is
        // written first so a repeated receipt never removes newly added items.
        localStorage.setItem(`cp-cleared-order:${orderId}`, "1");
        const bag = JSON.parse(localStorage.getItem("cp-bag") || "[]").flatMap((item) => {
          const line = context.lines.find((row) => row.key === item.key && JSON.stringify(row.config) === JSON.stringify(item.config));
          if (!line) return [item];
          const qty = item.qty - line.qty;
          return qty > 0 ? [{ ...item, qty }] : [];
        });
        localStorage.setItem("cp-bag", JSON.stringify(bag));
        if (!bag.length && localStorage.getItem(BAG_NOTE_KEY) === context.notesForm?.bagNotes) localStorage.removeItem(BAG_NOTE_KEY);
        window.dispatchEvent(new CustomEvent("bag:sync", { detail: bag }));
      }
      sessionStorage.removeItem(`cp-checkout-bag:${orderId}`);
      if (context.notesForm) {
        const form = JSON.parse(sessionStorage.getItem("cp-checkout-form") || "{}");
        sessionStorage.setItem("cp-checkout-form", JSON.stringify(clearSubmittedNotes(form, context.notesForm)));
      }
      sessionStorage.removeItem("cp-checkout-request");
    } catch { /* Browser storage never determines payment truth. */ }
  };
  if (navigator.locks) await navigator.locks.request("cp-paid-cart", clear);
  else clear();
}

export default function PaymentStatus({ review = false }) {
  const router = useRouter();
  const orderId = useSearchParams().get("order") || "";
  const [order, setOrder] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [retryQuote, setRetryQuote] = useState(null);
  const lock = useRef(false);
  const whatsappOpened = useRef(false);

  useEffect(() => {
    if (order?.channel !== "whatsapp" || whatsappOpened.current || new URLSearchParams(window.location.search).get("send") !== "whatsapp") return;
    whatsappOpened.current = true;
    window.history.replaceState(null, "", `/checkout/confirmed?order=${encodeURIComponent(orderId)}`);
    clearPurchasedBag(orderId).finally(() => window.location.assign(order.whatsappUrl));
  }, [order, orderId]);

  useEffect(() => {
    const controller = new AbortController();
    let timer; let checks = 0;
    async function load() {
      try {
        const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to check payment.");
        setOrder((previous) => JSON.stringify(previous) === JSON.stringify(data.order) ? previous : data.order); setReady(true);
        if (data.order.paymentStatus !== "unpaid") {
          setNotice("");
          try { sessionStorage.removeItem(`cp-payment-note:${orderId}`); } catch { /* Optional browser notice. */ }
        }
        if (data.order.channel === "whatsapp" || (data.order.paymentStatus === "paid" && (!data.order.paymentReview || data.order.paymentReceived))) {
          setNotice(""); setError("");
          await clearPurchasedBag(orderId);
        }
        if (data.order.channel !== "whatsapp" && ["unpaid", "pending", "authorized"].includes(data.order.paymentStatus) && checks++ < 12) timer = setTimeout(load, 5000);
      } catch (err) { if (err.name !== "AbortError") { setError(err.message); setReady(true); } }
    }
    try {
      const saved = sessionStorage.getItem(`cp-payment-note:${orderId}`);
      sessionStorage.removeItem(`cp-payment-note:${orderId}`);
      if (saved) queueMicrotask(() => { if (!controller.signal.aborted) setNotice(saved); });
    } catch { /* The status page also works without browser storage. */ }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [orderId, refresh]);

  const savedPhase = paymentRecovery(order);
  const retryReady = savedPhase === "awaiting" && order?.paymentStatus === "pending" && retryQuote?.quoteVersion === order.quoteVersion && retryQuote?.retryOf === order.paymentAttempts?.at(-1)?.reference;
  const phase = retryReady ? "ready" : savedPhase;
  const reference = order?.orderReference || orderId;
  const button = "rounded-full bg-[#111] px-6 py-2.5 text-white transition-colors hover:bg-[#333] disabled:opacity-50";
  const card = "rounded-lg border border-[#dedbd4] bg-white px-5 py-4 text-left leading-relaxed";
  const helpUrl = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(`Hi Colour Press, please check payment for order ${reference}.`)}`;

  const recover = async (action) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const unknown = action === "prepare" && order.paymentStatus === "pending";
      // The explicit retry action replaces the checkbox. Preserve the server's
      // current-attempt guard and record the customer's deliberate retry.
      const acknowledgement = unknown ? { retryOf: order.paymentAttempts.at(-1).reference, acceptDuplicateRisk: true } : {};
      const response = await fetch("/api/orders/recover", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, action, ...acknowledgement }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to prepare this payment.");
      if (action === "new-purchase") {
        sessionStorage.removeItem("cp-checkout-request");
        router.push("/shop");
      } else {
        setOrder(data.order);
        setRetryQuote(unknown ? { ...acknowledgement, quoteVersion: data.order.quoteVersion } : null);
        setNotice("Your details are saved. Review the current total before trying payment again.");
      }
    } catch (err) { setError(err.message); setRefresh((value) => value + 1); }
    finally { lock.current = false; setBusy(false); }
  };

  const pay = async () => {
    if (lock.current || !sdkReady || phase !== "ready") return;
    lock.current = true; setBusy(true); setError("");
    try {
      const response = await fetch("/api/payments/payhere/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, acceptedTotalMinor: order.totalMinor, quoteVersion: order.quoteVersion, ...(retryReady ? { retryOf: retryQuote.retryOf, acceptDuplicateRisk: true } : {}) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to open payment.");
      setNotice("");
      if (!["https://sandbox.payhere.lk/pay/checkout", "https://www.payhere.lk/pay/checkout"].includes(data.action)) throw new Error("Invalid payment destination.");
      setRetryQuote(null);
      const finish = (message = "") => { setNotice(message); lock.current = false; setBusy(false); setRefresh((value) => value + 1); };
      openPayHere(data.fields, { onComplete: () => finish(), onDismiss: () => finish("Payment window closed. Your order details are saved."), onError: () => finish("The payment window could not continue. Check the order status before trying again.") });
    } catch (err) { setError(err.message); lock.current = false; setBusy(false); setRefresh((value) => value + 1); }
  };

  if (order?.channel === "whatsapp") return <>
    <section className="bg-[#f4f3f0] px-4 pt-10 font-montreal text-center">
      <h1 className="text-[28px] font-medium">{order.status === "cancelled" ? "Order cancelled" : "Your order is confirmed"}</h1>
      <p className="mx-auto mt-3 max-w-lg text-[14px] leading-relaxed text-mid">Order {reference}. {order.paymentStatus === "paid" ? "Payment received. Thank you." : "Payment is pending. Our team will send payment details via WhatsApp."} Your submitted details and choices are saved below.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <a href={order.whatsappUrl} className={button}>Send order on WhatsApp</a>
        <a href={`/track-order?id=${encodeURIComponent(order.trackingId)}`} className="rounded-full border border-neutral-300 px-6 py-2.5 text-[14px]">Track your order</a>
      </div>
      <p className="mt-3 text-[12px] text-mid">Your order is already recorded. Sending the message again will not create another order.</p>
      <button type="button" disabled={busy} onClick={() => recover("new-purchase")} className="mt-4 text-[13px] text-mid underline underline-offset-4">Start another order</button>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </section>
    <OrderReceipt order={order} orderId={orderId} ready={ready} showStatusHeading={false} />
  </>;

  return <>
    <Script src="https://www.payhere.lk/lib/payhere-2.0.js" strategy="afterInteractive" onReady={() => setSdkReady(true)} onError={() => setError("Secure payment could not load. Refresh to try again.")} />
    <div className="bg-[#f4f3f0] px-4 pt-8 font-montreal">
      <div className="mx-auto max-w-[620px] space-y-3 text-center text-[14px]">
        {order?.paymentMode === "sandbox" && <p className="rounded-lg border border-[#d9d7d1] px-4 py-3">Sandbox test · No money is collected and this order will not be fulfilled.</p>}
        {notice && phase === "ready" && <p role="status" className="text-[#626262]">{notice}</p>}
        {phase === "ready" && <div className={card}>
          <h1 className="text-[24px]">{review ? "Review your order" : "Complete your payment"}</h1>
          <p className="mt-1 text-[#626262]">Order {reference} · The amount below is your confirmed order price.</p>
          <button type="button" disabled={busy || !sdkReady} onClick={pay} className={`${button} mt-4`}>{busy ? "Opening PayHere…" : `Pay ${receiptMoney(order.total)}`}</button>
        </div>}
        {phase === "awaiting" && <div role="status" className={card}>
          <h1 className="font-medium">Payment not confirmed yet</h1>
          <p className="mt-1 text-[#626262]">Your details are saved. If you submitted a payment, check its status before trying again. If your bank shows a charge or approval, please wait or contact us.</p>
          {order?.paymentStatus === "authorized" && <p className="mt-2 text-[#626262]">The card payment is authorized but has not been confirmed as captured.</p>}
          {order?.paymentStatus === "pending" && <div className="mt-4 border-t border-[#eee] pt-4">
            <button type="button" disabled={busy} onClick={() => recover("prepare")} className={button}>{busy ? "Checking payment…" : "Try payment again"}</button>
          </div>}
        </div>}
        {phase === "retry" && order?.status === "pending" && <div className={card}>
          <h1 className="font-medium">{order.paymentStatus === "unpaid" ? "Refresh your order price" : "Payment was not completed"}</h1>
          <p className="mt-1 text-[#626262]">Keep your order and delivery details. We’ll check the current price before your next payment attempt.</p>
          <button type="button" disabled={busy} onClick={() => recover("prepare")} className={`${button} mt-3`}>{busy ? "Checking price…" : "Review price and retry"}</button>
        </div>}
        {phase === "review" && <div className={card}><h1 className="font-medium">We need to check this payment</h1><p className="mt-1 text-[#626262]">Please contact Colour Press with order {reference}. Your details are saved; don’t make another payment for this order yet.</p></div>}
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 leading-relaxed text-red-700">{error}</p>}
        {["awaiting", "review"].includes(phase) && <><button type="button" onClick={() => { setError(""); setNotice(`Checking order ${reference}…`); setRefresh((value) => value + 1); }} className="underline underline-offset-4">Check payment status</button><p><a href={helpUrl} target="_blank" rel="noopener noreferrer" className="text-[#555] underline underline-offset-4">Contact us about this order</a></p></>}
        {phase === "complete" && order?.paymentStatus === "paid" && !order.paymentReview && <button type="button" disabled={busy} onClick={() => recover("new-purchase")} className="text-[#555] underline underline-offset-4">Start another order</button>}
      </div>
    </div>
    <OrderReceipt order={order} orderId={orderId} ready={ready} review={review} showStatusHeading={phase === "complete" || phase === "loading"} />
  </>;
}
