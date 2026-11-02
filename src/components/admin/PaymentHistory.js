"use client";

import { useState } from "react";
import { attemptsFor } from "@/lib/payment-attempt-history";

const money = (minor) => `LKR ${(Number(minor || 0) / 100).toLocaleString("en-LK", { minimumFractionDigits: 2 })}`;
const date = (value) => value ? new Date(value).toLocaleString("en-LK") : "—";

export default function PaymentHistory({ order, onReconcile }) {
  const [all, setAll] = useState(false);
  const attempts = attemptsFor(order);
  const events = all ? order.paymentEvents || [] : (order.paymentEvents || []).slice(-20);
  const needsInvestigation = attempts.length > 0 && (
    order.paymentReview === true
    || (order.paymentStatus === "paid" && order.captureVerified !== true)
    || attempts.some((attempt) => ["pending", "authorized"].includes(attempt.state))
  );
  return <section className="border-t border-[#f1f1f3] pt-4 text-sm leading-relaxed">
    <div className="flex flex-wrap items-center justify-between gap-3"><h4 className="font-medium">Payment record</h4>{needsInvestigation && <button type="button" onClick={onReconcile} className="h-8 rounded-sm bg-neutral-100 px-3 text-[13px] text-[#0071e3] hover:bg-neutral-200">Investigate in PayHere</button>}</div>
    <p className="mt-1 text-[#6e6e73]">{order.paymentMode === "sandbox" ? "Sandbox test · do not fulfil" : "Live payment"} · {order.paymentStatus}</p>
    {order.paymentStatus === "paid" && order.captureVerified !== true && <p className="mt-2 rounded-sm bg-neutral-50 px-3 py-2 text-[#626269]">{order.paymentReview ? "Payment recorded. Resolve the investigation below before fulfilment." : "Verify this payment in PayHere before confirming fulfilment."}</p>}
    {order.paymentReview && <div className="mt-3 rounded-sm bg-amber-50 px-3 py-2 text-amber-900"><p>Payment requires investigation before fulfilment or another charge.</p>{order.paymentReviewReasons?.map((reason) => <p key={reason} className="mt-1 text-xs">{reason}</p>)}</div>}
    {attempts.length > 0 && <div className="mt-3 divide-y divide-[#eeeef0]">{attempts.map((attempt) => <div key={attempt.reference} className="flex flex-wrap justify-between gap-2 py-2 text-[13px]"><div><p className="break-all">{attempt.reference}</p><p className="mt-0.5 text-xs text-[#6e6e73]">Opened {date(attempt.startedAt)} · {attempt.state}</p></div><span className="whitespace-nowrap tabular-nums">{money(attempt.amountMinor)}</span></div>)}</div>}
    {(order.paymentTransactions || []).map((transaction) => <div key={transaction.paymentId} className="mt-2 rounded-sm bg-neutral-50 px-3 py-2 text-[13px]"><p className="break-all">PayHere {transaction.paymentId} · {transaction.state}</p><p className="text-[#6e6e73]">{money(transaction.amountMinor)} · {transaction.source === "manual_dashboard" ? "Verified manually in PayHere" : "PayHere notification"}</p></div>)}
    {!order.paymentTransactions?.length && order.paymentId && <p className="mt-2 break-all text-[#6e6e73]">PayHere reference: {order.paymentId}</p>}
    {order.reconciliations?.length > 0 && <details className="mt-3"><summary className="cursor-pointer text-[#626269]">Admin verification history</summary><ul className="mt-2 space-y-3">{order.reconciliations.map((record) => <li key={record.key} className="rounded-sm bg-neutral-50 px-3 py-2 text-[13px]"><p>{record.adminName} · {date(record.at)}</p><p className="text-[#6e6e73]">{record.outcome} · {record.paymentId || "No transaction confirmed"} · {money(record.amountMinor)}</p><p className="text-xs text-[#6e6e73]">Dashboard transaction time: {date(record.transactionAt)}</p><p className="mt-1 whitespace-pre-wrap">{record.evidence}</p></li>)}</ul></details>}
    <details className="mt-3"><summary className="cursor-pointer text-[#626269]">Payment event history</summary><ul className="mt-2 space-y-1 text-xs text-[#626269]">{events.map((event) => <li key={event.key}>{date(event.receivedAt)} · {({ "2": "paid", "0": "pending", "-1": "cancelled", "-2": "failed", "-3": "chargeback", unknown_retry_acknowledged: "Customer requested payment retry" })[event.code] || event.code} · {event.source === "manual_dashboard" ? "Admin dashboard verification" : event.source === "customer" ? "Customer" : "PayHere"}{event.paymentId === "0" ? " · No transaction reference (payment ID 0)" : event.paymentId ? ` · Payment ID: ${event.paymentId}` : ""}</li>)}</ul>{!all && (order.paymentEvents?.length || 0) > 20 && <button type="button" onClick={() => setAll(true)} className="mt-2 text-[#0071e3]">Show all events</button>}</details>
  </section>;
}
