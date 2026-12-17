"use client";

import { useEffect, useRef, useState } from "react";
import { DELIVERY_AREAS } from "@/config/pricing";
import { formatDeliveryWindow } from "@/lib/delivery-dates";

const money = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (n) => `LKR ${money.format(n)}`;

// Lowest delivery fee, for one-line summaries ("Delivery from LKR X")
export const DELIVERY_FROM = Math.min(...DELIVERY_AREAS.map((area) => area.fee));

// "Delivery fees" popup. Uses the native <dialog> in modal mode, which gives Esc to close,
// a focus trap and an inert page behind it. Click outside (on the backdrop) also closes it.
export default function DeliveryFeesDialog({ open, onClose }) {
  const ref = useRef(null);
  const [estimate, setEstimate] = useState(null);
  const [estimateState, setEstimateState] = useState("idle");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (!open) {
      if (dialog.open) dialog.close();
      return undefined;
    }
    if (!dialog.open) dialog.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    fetch("/api/delivery-estimate", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Delivery dates are unavailable.");
        setEstimate(data.estimate);
        setEstimateState("ready");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setEstimateState("error");
      });
    return () => controller.abort();
  }, [open]);

  const visibleEstimateState = open && estimateState === "idle" ? "loading" : estimateState;

  return (
    <dialog
      ref={ref}
      aria-labelledby="delivery-fees-title"
      onClose={onClose}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className="m-auto w-[min(92vw,440px)] bg-white p-0 font-sans text-[#111] backdrop:bg-[rgba(42,36,32,0.35)]"
    >
      <div className="px-6 pt-5 pb-6">
        <div className="flex items-center justify-between">
          <h2 id="delivery-fees-title" className="text-[16px] font-normal">
            Delivery
          </h2>
          <button type="button" onClick={onClose} className="text-[13px] font-normal underline underline-offset-2">
            Close
          </button>
        </div>
        <div className="mt-4 rounded-xl border border-[#e8e8e8] bg-[#fafaf9] px-4 py-4">
          <p className="text-[14px] font-medium">Estimated delivery</p>
          {visibleEstimateState === "ready" && estimate ? (
            <>
              <p className="mt-1 text-[14px] font-semibold leading-snug">{formatDeliveryWindow(estimate)}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[#5f5b55]">Expected within this window. Weekends and Colour Press non-working dates are excluded.</p>
            </>
          ) : visibleEstimateState === "error" ? (
            <p className="mt-1 text-[13px] leading-relaxed text-[#5f5b55]">The current delivery window will be confirmed at checkout.</p>
          ) : (
            <p className="mt-1 text-[13px] leading-relaxed text-[#5f5b55]">Calculating the current delivery window…</p>
          )}
        </div>
        <table className="mt-4 w-full text-left text-[13px] leading-[1.5] font-normal">
          <thead>
            <tr className="border-b border-[#D6D2C4] uppercase">
              <th scope="col" className="py-2 font-normal">Option</th>
              <th scope="col" className="py-2 font-normal">Fee</th>
              <th scope="col" className="py-2 font-normal">Time</th>
            </tr>
          </thead>
          <tbody>
            {DELIVERY_AREAS.map((area) => (
              <tr key={area.id} className="border-b border-[#D6D2C4]">
                <td className="py-2 pr-3">{area.label}</td>
                <td className="py-2 pr-3 font-montreal whitespace-nowrap tabular-nums">{rs(area.fee)}</td>
                <td className="py-2">{area.time}</td>
              </tr>
            ))}
            <tr>
              <td className="py-2 pr-3">Pickup</td>
              <td className="py-2 pr-3 whitespace-nowrap tabular-nums">Free</td>
              <td className="py-2">When ready, in person or by PickMe Flash</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-4 text-[13px] leading-[1.5] font-normal">
          Every book is made to order. The estimate above uses the current production schedule; delivery takes {DELIVERY_AREAS[0].time} from dispatch.
        </p>
      </div>
    </dialog>
  );
}
