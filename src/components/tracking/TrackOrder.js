"use client";

import { useEffect, useState } from "react";

const stages = {
  delivery: [
    ["confirmed", "Order confirmed", "Your payment is confirmed and your order is in our hands."],
    ["processing", "Made for you", "We are preparing your stationery with care."],
    ["shipped", "On its way", "Your order has left Colour Press and is travelling to you."],
    ["delivered", "Delivered", "Your order has reached its destination."],
  ],
  pickup: [
    ["confirmed", "Order confirmed", "Your payment is confirmed and your order is in our hands."],
    ["processing", "Made for you", "We are preparing your stationery with care."],
    ["shipped", "Ready for pickup", "Your order is ready for collection. Please check your message for pickup details."],
    ["delivered", "Collected", "Your order has been collected."],
  ],
};

export default function TrackOrder() {
  const [input, setInput] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) {
      fetchOrder(id);
    }
  }, []);

  async function fetchOrder(id) {
    setLoading(true); setError(""); setOrder(null);
    try {
      const response = await fetch(`/api/track-order?id=${encodeURIComponent(id.trim())}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "We couldn't find that order.");
      setInput(id.trim().toUpperCase());
      setOrder(data.order);
    } catch (issue) { setError(issue.message); }
    finally { setLoading(false); }
  }

  async function lookUp(event) {
    event.preventDefault();
    fetchOrder(input);
  }

  const steps = stages[order?.fulfilment] || stages.delivery;
  const active = order?.status === "pending" ? 0 : steps.findIndex(([key]) => key === order?.status);
  const current = order?.status === "cancelled" ? "Order cancelled" : active < 0 ? "Your order is confirmed" : steps[active][1];

  return <main className="min-h-screen bg-bg px-pad pb-24 pt-28 font-glacial text-ink md:pt-36">
    <div className="mx-auto max-w-[1080px]">
      <p className="animate-rise text-[12px] uppercase tracking-[0.18em] text-ink/50">Colour Press / Your order</p>
      <h1 className="mt-5 animate-rise font-serif text-[clamp(42px,6vw,76px)] leading-[0.98] tracking-tight italic [animation-delay:80ms]">Track your order.</h1>
      <p className="mt-5 max-w-[560px] animate-rise text-[17px] leading-relaxed text-ink/70 [animation-delay:160ms]">A little window into what happens next. Enter the tracking ID from your order confirmation to see how your stationery is coming along.</p>
      <form onSubmit={lookUp} className="mt-10 flex max-w-[640px] flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="tracking-id">Tracking ID</label>
        <input id="tracking-id" autoComplete="off" spellCheck="false" value={input} onChange={(event) => setInput(event.target.value)} placeholder="CPTRK-…" required maxLength={38} className="min-h-12 min-w-0 flex-1 rounded-md border border-ink/15 bg-white px-4 font-montreal text-[15px] uppercase outline-none placeholder:normal-case focus:border-ink focus:ring-2 focus:ring-ink/10" />
        <button type="submit" disabled={loading} className="min-h-12 rounded-full bg-ink px-8 font-montreal text-[14px] text-white transition-transform hover:-translate-y-0.5 disabled:opacity-50">{loading ? "Finding your order…" : "Track order"}</button>
      </form>
      {error && <p role="alert" className="mt-4 max-w-[640px] rounded-md bg-red-50 px-4 py-3 text-red-700">{error}</p>}
      {order && <div key={`${order.trackingId}-${order.status}`} className="mt-12 grid gap-12 border-t border-ink/15 pt-10 animate-rise lg:grid-cols-[minmax(0,1fr)_280px]">
        <section aria-label="Order progress">
          <p className="text-[12px] uppercase tracking-[0.16em] text-ink/50">{order.reference}</p>
          <h2 className="mt-3 font-serif text-[clamp(34px,4vw,54px)] leading-tight italic">{current}</h2>
          {order.sandbox && <p className="mt-3 text-[13px] text-ink/55">Sandbox order · no real delivery will take place.</p>}
          {order.status === "cancelled" ? <p className="mt-5 max-w-[560px] text-ink/70">This order has been cancelled. If you have a question, please contact Colour Press with your order reference.</p> : <ol className="mt-10 space-y-0">
            {steps.map(([key, title, description], index) => {
              const done = index <= active;
              const now = index === active;
              const recorded = order.history.find((item) => item.status === key);
              const date = key === "confirmed" ? order.confirmedAt : recorded?.at;
              return <li key={key} className="relative flex gap-5 pb-9 last:pb-0">
                {index < steps.length - 1 && <span aria-hidden="true" className={`absolute left-[13px] top-7 h-[calc(100%-28px)] w-px ${index < active ? "bg-ink" : "bg-ink/15"}`} />}
                <span aria-hidden="true" className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full border text-[12px] transition-colors duration-500 ${done ? "border-ink bg-ink text-white" : "border-ink/25 bg-bg text-ink/35"}`}>{done ? "✓" : String(index + 1)}</span>
                <div className={done ? "text-ink" : "text-ink/45"}>
                  <h3 className={`font-montreal text-[17px] ${now ? "font-medium" : ""}`}>{title}{now && <span className="ml-2 inline-block size-1.5 rounded-full bg-brand-teal align-middle motion-safe:animate-pulse" />}</h3>
                  <p className="mt-1 max-w-[520px] text-[14px] leading-relaxed">{description}</p>
                  {date && <p className="mt-2 text-[12px]">{new Date(date).toLocaleDateString("en-LK", { day: "numeric", month: "long", year: "numeric" })}</p>}
                </div>
              </li>;
            })}
          </ol>}
        </section>
        <aside className="h-fit rounded-lg bg-neutral-50 p-6">
          <p className="text-[12px] uppercase tracking-[0.16em] text-ink/50">Your order</p>
          <ul className="mt-5 space-y-3 text-[14px]">{order.items.map((item, index) => <li key={index} className="flex justify-between gap-4"><span>{item.name}</span><span className="shrink-0 text-ink/50">× {item.quantity}</span></li>)}</ul>
          <p className="mt-6 border-t border-ink/10 pt-4 text-[13px] text-ink/60">{order.fulfilment === "pickup" ? "Pickup" : "Delivery"} · Ordered {new Date(order.placedAt).toLocaleDateString("en-LK", { day: "numeric", month: "long", year: "numeric" })}</p>
        </aside>
      </div>}
    </div>
  </main>;
}
