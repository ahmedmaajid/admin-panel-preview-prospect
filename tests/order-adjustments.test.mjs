import test from "node:test";
import assert from "node:assert/strict";
import { adjustmentAmount, adjustmentUpdate, saveOrderAdjustment } from "../src/lib/order-adjustments.js";
import { orderFinancials, financialEditReason, orderBalanceSettled } from "../src/lib/order-financials.js";
import { allowedOrderStatuses } from "../src/lib/order-status.js";
import { hasVerifiedPayment } from "../src/lib/payment-attempts.js";
import { workshopRows, workshopCsv } from "../src/lib/workshop-log.js";

const admin = { _id: "admin1", displayName: "Shop Admin" };
const stamp = "2026-11-02T10:00:00.000Z";
const fixture = extra => ({ _id: "one", orderId: "CPTEST", updatedAt: stamp, paymentRevision: 0, channel: "whatsapp", status: "confirmed", paymentStatus: "unpaid", total: 3000, totalMinor: 300000, currency: "LKR", paymentMode: "live", orderAdjustments: [], manualPaymentEvents: [], manualRefundEvents: [], items: [{ name: "Notebook", quantity: 1, lineTotal: 3000 }], ...extra });
const request = (extra = {}) => ({ action: "charge", orderId: "CPTEST", updatedAt: stamp, requestId: "adjustment-00000001", note: "Art paper inserts", amount: "700", ...extra });

test("cancelled WhatsApp order can record a missed partial receipt then its refund without reopening or notifying", async () => {
  const model = repository(fixture({ status: "cancelled" }));
  let order = await saveOrderAdjustment(model, request({ action: "receive", amount: "500", note: "Verified earlier bank deposit" }), admin);
  assert.equal(order.status, "cancelled");
  assert.equal(order.paymentStatus, "unpaid");
  assert.equal(orderFinancials(order).receivedMinor, 50000);
  assert.equal(order.emailEvents, undefined);
  order = await saveOrderAdjustment(model, request({ action: "refund", amount: "500", updatedAt: order.updatedAt, requestId: "refund-missed-00001" }), admin);
  assert.equal(orderFinancials(order).receivedMinor, 0);
  assert.equal(order.status, "cancelled");
  assert.equal(order.emailEvents, undefined);
});

test("cancelled receipt rejects excess, reviewed orders and unverified PayHere", () => {
  assert.throws(() => adjustmentUpdate(fixture({ status: "cancelled" }), request({ action: "receive", amount: "3001" }), admin), /balance changed/);
  assert.throws(() => adjustmentUpdate(fixture({ status: "cancelled", paymentReview: true }), request({ action: "receive" }), admin), /review/);
  assert.throws(() => adjustmentUpdate(fixture({ status: "cancelled", channel: "payhere" }), request({ action: "receive" }), admin), /Cancelled/);
});

test("a full missed receipt remains cancelled and retries are idempotent", async () => {
  const model = repository(fixture({ status: "cancelled" }));
  const body = request({ action: "receive", amount: "3000" });
  await saveOrderAdjustment(model, body, admin);
  const order = await saveOrderAdjustment(model, body, admin);
  assert.equal(order.status, "cancelled");
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.manualPaymentEvents.length, 1);
  assert.equal(orderFinancials(order).receivedMinor, 300000);
});
function repository(initial, beforeWrite) {
  let saved = structuredClone(initial);
  return {
    value: () => structuredClone(saved),
    findOne(query) { return { async lean() { return query.orderId === saved.orderId ? structuredClone(saved) : null; } }; },
    findOneAndUpdate(filter, update) { return { async lean() {
      if (beforeWrite) beforeWrite(saved);
      const revisionMatches = typeof filter.paymentRevision === "object" ? saved.paymentRevision === undefined : filter.paymentRevision === saved.paymentRevision;
      if (filter.status !== saved.status || filter.paymentStatus !== saved.paymentStatus ||
          (typeof filter.paymentReview === "object" ? saved.paymentReview !== undefined : filter.paymentReview !== saved.paymentReview) ||
          (filter.captureVerified === true && saved.captureVerified !== true)) return null;
      if (!revisionMatches || new Date(filter.updatedAt).getTime() !== new Date(saved.updatedAt).getTime() ||
          saved.orderAdjustments.some(entry => entry.key === filter["orderAdjustments.key"].$ne) || saved.manualPaymentEvents.some(entry => entry.key === filter["manualPaymentEvents.key"].$ne) || (saved.manualRefundEvents || []).some(entry => entry.key === filter["manualRefundEvents.key"].$ne)) return null;
      Object.assign(saved, structuredClone(update.$set || {}));
      for (const [key, entry] of Object.entries(update.$push || {})) (saved[key] ||= []).push(structuredClone(entry));
      saved.paymentRevision = (saved.paymentRevision || 0) + (update.$inc?.paymentRevision || 0);
      saved.updatedAt = new Date(new Date(saved.updatedAt).getTime() + 1).toISOString();
      return structuredClone(saved);
    } }; },
  };
}

test("extra charges and discounts preserve checkout, items and payment status", async () => {
  const original = fixture(); const model = repository(original);
  let order = await saveOrderAdjustment(model, request(), admin);
  order = await saveOrderAdjustment(model, request({ action: "discount", amount: "200", updatedAt: order.updatedAt, requestId: "adjustment-00000002", note: "Agreed bulk discount" }), admin);
  assert.deepEqual(orderFinancials(order), { originalMinor: 300000, adjustmentMinor: 50000, priceAdjustmentMinor: 50000, refundReductionMinor: 0, totalMinor: 350000, grossReceivedMinor: 0, refundedMinor: 0, receivedMinor: 0, dueMinor: 350000, creditMinor: 0 });
  assert.equal(order.totalMinor, original.totalMinor); assert.equal(order.total, original.total);
  assert.deepEqual(order.items, original.items); assert.equal(order.paymentStatus, "unpaid");
  assert.equal(order.orderAdjustments[0].adminName, "Shop Admin");
  assert.equal(order.emailEvents, undefined);
});

test("paid legacy orders acquire a balance, then record only that additional receipt", async () => {
  const model = repository(fixture({ paymentStatus: "paid", paidAt: stamp }));
  let order = await saveOrderAdjustment(model, request(), admin);
  assert.equal(orderFinancials(order).receivedMinor, 300000);
  assert.equal(orderFinancials(order).dueMinor, 70000);
  assert.ok(!allowedOrderStatuses(order).includes("processing"));
  order = await saveOrderAdjustment(model, request({ action: "receive", updatedAt: order.updatedAt, requestId: "receipt-000000001", note: "Bank reference 123" }), admin);
  assert.equal(orderFinancials(order).receivedMinor, 370000);
  assert.equal(orderFinancials(order).dueMinor, 0);
  assert.equal(order.manualPaymentEvents[0].amountMinor, 70000);
  assert.equal(order.paidAt, stamp); assert.equal(order.totalMinor, 300000);
  assert.ok(allowedOrderStatuses(order).includes("processing"));
});

test("discount before payment records the reduced amount; later extras stay unpaid", async () => {
  const model = repository(fixture());
  let order = await saveOrderAdjustment(model, request({ action: "discount", amount: "500" }), admin);
  order = await saveOrderAdjustment(model, request({ action: "receive", amount: "2500", updatedAt: order.updatedAt, requestId: "receipt-000000001", note: "Bank receipt" }), admin);
  assert.equal(order.adminReceivedMinor, 250000); assert.equal(order.paymentStatus, "paid");
  order = await saveOrderAdjustment(model, request({ amount: "100", updatedAt: order.updatedAt, requestId: "adjustment-00000003" }), admin);
  assert.equal(orderFinancials(order).dueMinor, 10000);
  assert.equal(orderFinancials(order).receivedMinor, 250000);
});

test("discount after payment shows an overpayment without fabricating a refund", async () => {
  const model = repository(fixture({ paymentStatus: "paid" }));
  const order = await saveOrderAdjustment(model, request({ action: "discount", amount: "500" }), admin);
  assert.equal(orderFinancials(order).creditMinor, 50000);
  assert.equal(orderFinancials(order).receivedMinor, 300000);
  assert.equal(order.paymentStatus, "paid"); assert.equal(order.manualPaymentEvents.length, 0);
});

test("a ribbon refund clears credit without reducing sales twice or touching receipts", async () => {
  const original = fixture({paymentStatus:"paid",emailEvents:[{key:"original-email"}]});
  const model = repository(original);
  let order = await saveOrderAdjustment(model,request({action:"discount",amount:"200",note:"Ribbon unavailable"}),admin);
  order = await saveOrderAdjustment(model,request({action:"refund",amount:"200",note:"Bank transfer refund ABC",updatedAt:order.updatedAt,requestId:"refund-000000001"}),admin);
  const totals = orderFinancials(order);
  assert.equal(totals.totalMinor,280000);
  assert.equal(totals.grossReceivedMinor,300000);
  assert.equal(totals.refundedMinor,20000);
  assert.equal(totals.receivedMinor,280000);
  assert.equal(totals.creditMinor,0);
  assert.equal(totals.dueMinor,0);
  assert.equal(order.totalMinor,300000);
  assert.deepEqual(order.items,original.items);
  assert.deepEqual(order.emailEvents,original.emailEvents);
  assert.equal(order.paymentStatus,"paid");
  assert.equal(order.manualPaymentEvents.length,0);
  assert.equal(order.manualRefundEvents[0].adminName,"Shop Admin");
});

test("partial refunds, retries and record corrections preserve an audit trail", async () => {
  const model = repository(fixture({paymentStatus:"paid"}));
  let order = await saveOrderAdjustment(model,request({action:"discount",amount:"200"}),admin);
  const refund = request({action:"refund",amount:"75",updatedAt:order.updatedAt,requestId:"refund-000000001"});
  order = await saveOrderAdjustment(model,refund,admin);
  await saveOrderAdjustment(model,refund,admin);
  assert.equal(orderFinancials(order).creditMinor,12500);
  assert.equal(model.value().manualRefundEvents.length,1);
  await assert.rejects(saveOrderAdjustment(model,{...refund,amount:"76"},admin),/already used/);
  await assert.rejects(saveOrderAdjustment(model,{...refund,action:"charge"},admin),/already used/);
  const reversal=request({action:"reverse-refund",amount:undefined,reverses:refund.requestId,updatedAt:order.updatedAt,requestId:"refund-reverse-001",note:"Wrong refund reference; record correction"});
  order=await saveOrderAdjustment(model,reversal,admin);
  await saveOrderAdjustment(model,reversal,admin);
  assert.equal(order.manualRefundEvents.length,2);
  assert.equal(orderFinancials(order).refundedMinor,0);
  assert.equal(orderFinancials(order).creditMinor,20000);
  assert.equal(orderFinancials(order).totalMinor,280000);
  await assert.rejects(saveOrderAdjustment(model,{...reversal,updatedAt:order.updatedAt,requestId:"refund-reverse-002"},admin),/already reversed/);
});

test("refund limits, unpaid orders and concurrent saves cannot invent or duplicate money", async () => {
  await assert.rejects(saveOrderAdjustment(repository(fixture()),request({action:"refund",amount:"1"}),admin),/net payment/);
  const model=repository(fixture({paymentStatus:"paid"}));
  let order=await saveOrderAdjustment(model,request({action:"discount",amount:"200"}),admin);
  await assert.rejects(saveOrderAdjustment(model,request({action:"refund",amount:"3000.01",updatedAt:order.updatedAt}),admin),/already used/);
  await assert.rejects(saveOrderAdjustment(model,request({action:"refund",amount:"3000.01",updatedAt:order.updatedAt,requestId:"refund-too-large1"}),admin),/net payment/);
  const refund=request({action:"refund",amount:"200",updatedAt:order.updatedAt,requestId:"refund-000000001"});
  const results=await Promise.allSettled([saveOrderAdjustment(model,refund,admin),saveOrderAdjustment(model,{...refund,requestId:"refund-000000002"},admin)]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.equal(orderFinancials(model.value()).refundedMinor,20000);
  await assert.rejects(saveOrderAdjustment(model,{...refund,amount:"2800.01",updatedAt:model.value().updatedAt,requestId:"refund-000000003"},admin),/net payment/);
});

test("later receipts after a refund retain gross payment history for WhatsApp and PayHere", async () => {
  for(const channel of ["whatsapp","payhere"]) {
    const transaction={paymentId:"P1",amountMinor:300000,state:"paid"};
    const model=repository(fixture({channel,paymentStatus:"paid",captureVerified:true,paymentTransactions:[transaction],manualRefundEvents:undefined}));
    let order=await saveOrderAdjustment(model,request({action:"discount",amount:"200"}),admin);
    order=await saveOrderAdjustment(model,request({action:"refund",amount:"200",updatedAt:order.updatedAt,requestId:"refund-000000001"}),admin);
    order=await saveOrderAdjustment(model,request({action:"charge",amount:"100",updatedAt:order.updatedAt,requestId:"charge-000000001"}),admin);
    assert.equal(orderFinancials(order).dueMinor,10000);
    order=await saveOrderAdjustment(model,request({action:"receive",amount:"100",updatedAt:order.updatedAt,requestId:"receipt-000000001"}),admin);
    assert.equal(orderFinancials(order).grossReceivedMinor,310000);
    assert.equal(orderFinancials(order).receivedMinor,290000);
    assert.equal(orderFinancials(order).totalMinor,290000);
    assert.equal(orderFinancials(order).dueMinor,0);
    assert.deepEqual(order.paymentTransactions,[transaction]);
  }
});

test("partial and full refunds work directly without creating a discount", async () => {
  for (const amount of ["200", "3000"]) {
    const model=repository(fixture({paymentStatus:"paid"}));
    const order=await saveOrderAdjustment(model,request({action:"refund",amount}),admin);
    const totals=orderFinancials(order);
    const expected=300000-Number(amount)*100;
    assert.equal(totals.totalMinor,expected);
    assert.equal(totals.receivedMinor,expected);
    assert.equal(totals.dueMinor,0);
    assert.equal(totals.creditMinor,0);
    assert.equal(order.orderAdjustments.length,0);
    assert.equal(order.manualRefundEvents[0].valueReductionMinor,Number(amount)*100);
    assert.equal(order.totalMinor,300000);
    assert.equal(order.paymentStatus,"paid");
    if(amount==="3000") assert.ok(!allowedOrderStatuses(order).includes("processing"));
  }
});

test("refund uses existing discount credit first and reduces only the remainder", async () => {
  const model=repository(fixture({paymentStatus:"paid"}));
  let order=await saveOrderAdjustment(model,request({action:"discount",amount:"200"}),admin);
  order=await saveOrderAdjustment(model,request({action:"refund",amount:"500",updatedAt:order.updatedAt,requestId:"refund-000000001"}),admin);
  assert.equal(order.manualRefundEvents[0].valueReductionMinor,30000);
  assert.equal(orderFinancials(order).totalMinor,250000);
  assert.equal(orderFinancials(order).receivedMinor,250000);
  assert.equal(orderFinancials(order).dueMinor,0);
});

test("direct refund corrections restore value and payment without erasing records", async () => {
  const model=repository(fixture({paymentStatus:"paid"}));
  let order=await saveOrderAdjustment(model,request({action:"refund",amount:"200"}),admin);
  order=await saveOrderAdjustment(model,request({action:"reverse-refund",amount:undefined,reverses:"adjustment-00000001",requestId:"refund-reverse-001",updatedAt:order.updatedAt}),admin);
  assert.equal(orderFinancials(order).totalMinor,300000);
  assert.equal(orderFinancials(order).receivedMinor,300000);
  assert.equal(orderFinancials(order).refundedMinor,0);
  assert.equal(order.manualRefundEvents.length,2);
  assert.equal(order.manualRefundEvents[1].valueReductionMinor,-20000);
});

test("legacy credit-only refund records remain unchanged and can be corrected", async () => {
  const original=fixture({paymentStatus:"paid",orderAdjustments:[{key:"discount-original",kind:"discount",deltaMinor:-20000}],manualRefundEvents:[{key:"refund-original",kind:"refund",amountMinor:20000}]});
  assert.equal(orderFinancials(original).totalMinor,280000);
  assert.equal(orderFinancials(original).receivedMinor,280000);
  const order=await saveOrderAdjustment(repository(original),request({action:"reverse-refund",amount:undefined,reverses:"refund-original"}),admin);
  assert.equal(orderFinancials(order).totalMinor,280000);
  assert.equal(orderFinancials(order).receivedMinor,300000);
});

test("cancelled paid orders permit refund records but retain other adjustment protections", async () => {
  const model=repository(fixture({status:"cancelled",paymentStatus:"paid"}));
  const order=await saveOrderAdjustment(model,request({action:"refund",amount:"3000"}),admin);
  assert.equal(order.status,"cancelled");
  assert.equal(orderFinancials(order).totalMinor,0);
  assert.equal(orderFinancials(order).receivedMinor,0);
  await assert.rejects(saveOrderAdjustment(model,request({action:"charge",updatedAt:order.updatedAt,requestId:"charge-000000001"}),admin),/Cancelled orders/);
  for(const extra of [{paymentReview:true,paymentStatus:"paid"},{channel:"payhere",paymentStatus:"paid",captureVerified:false},{channel:"payhere",paymentStatus:"pending"}]) {
    await assert.rejects(saveOrderAdjustment(repository(fixture(extra)),request({action:"refund",amount:"200"}),admin));
  }
});

test("reversals preserve history and cannot reverse the same adjustment twice", async () => {
  const model = repository(fixture());
  let order = await saveOrderAdjustment(model, request(), admin);
  const reverse = request({ action: "reverse", amount: undefined, reverses: "adjustment-00000001", updatedAt: order.updatedAt, requestId: "reverse-000000001", note: "Customer no longer needs inserts" });
  order = await saveOrderAdjustment(model, reverse, admin);
  assert.equal(order.orderAdjustments.length, 2); assert.equal(orderFinancials(order).totalMinor, 300000);
  await assert.rejects(saveOrderAdjustment(model, { ...reverse, updatedAt: order.updatedAt, requestId: "reverse-000000002" }, admin), /already reversed/);
  assert.equal(model.value().orderAdjustments.length, 2);
});

test("retrying the same save is idempotent, but reusing its key for another value is rejected", async () => {
  const model = repository(fixture()); const body = request();
  await saveOrderAdjustment(model, body, admin);
  await saveOrderAdjustment(model, body, admin);
  assert.equal(model.value().orderAdjustments.length, 1);
  await assert.rejects(saveOrderAdjustment(model, { ...body, amount: "900" }, admin), /already used/);
  await assert.rejects(saveOrderAdjustment(model, body, { _id: "other-admin" }), /already used/);
});

test("simultaneous writes and stale receipts cannot silently overwrite another admin", async () => {
  const model = repository(fixture());
  const results = await Promise.allSettled([saveOrderAdjustment(model, request(), admin), saveOrderAdjustment(model, request({ requestId: "adjustment-00000002" }), admin)]);
  assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(model.value().orderAdjustments.length, 1);
  await assert.rejects(saveOrderAdjustment(model, request({ action: "receive", amount: "3700", requestId: "receipt-000000001" }), admin), /order changed/);
  assert.equal(model.value().paymentStatus, "unpaid");
});

test("receipt retry cannot count money twice", async () => {
  const model = repository(fixture({ paymentStatus: "paid" }));
  const adjusted = await saveOrderAdjustment(model, request(), admin);
  const body = request({ action: "receive", updatedAt: adjusted.updatedAt, requestId: "receipt-000000001" });
  await saveOrderAdjustment(model, body, admin); await saveOrderAdjustment(model, body, admin);
  assert.equal(model.value().manualPaymentEvents.length, 1); assert.equal(model.value().adminReceivedMinor, 370000);
});

test("strict money parsing and total bounds reject invalid adjustments", () => {
  assert.equal(adjustmentAmount("10.01"), 1001);
  for (const value of ["0", "-1", "NaN", "1e3", "2.001", "1000000.01", " 1", 100, null]) assert.throws(() => adjustmentAmount(value));
  assert.throws(() => adjustmentUpdate(fixture(), request({ action: "discount", amount: "3000.01" }), admin), /revised total/);
  assert.throws(() => adjustmentUpdate(fixture(), request({ amount: "1000000" }), admin), /revised total/);
});

test("full discounts allow fulfilment without claiming a payment was received", async () => {
  const model = repository(fixture());
  const order = await saveOrderAdjustment(model, request({ action: "discount", amount: "3000" }), admin);
  assert.equal(order.paymentStatus, "unpaid"); assert.equal(orderFinancials(order).receivedMinor, 0);
  assert.equal(orderBalanceSettled(order), true); assert.ok(allowedOrderStatuses(order).includes("processing"));
  assert.equal(orderBalanceSettled({ channel: "whatsapp", paymentStatus: "unpaid" }), false);
});

test("unresolved PayHere, cancelled and reviewed orders are protected", async () => {
  for (const extra of [{ channel: "payhere", paymentStatus: "pending" }, { channel: "payhere", paymentStatus: "authorized" }, { channel: "payhere", paymentStatus: "paid", captureVerified: false }, { status: "cancelled" }, { paymentReview: true }, { paymentStatus: "refunded" }]) {
    const order = fixture(extra); assert.ok(financialEditReason(order));
    await assert.rejects(saveOrderAdjustment(repository(order), request(), admin));
  }
});

test("verified PayHere amount and transactions remain intact when recording offline extras", async () => {
  const transaction = { paymentId: "P1", state: "paid", amountMinor: 300000, currency: "LKR", source: "payhere_notify" };
  const model = repository(fixture({ channel: "payhere", paymentStatus: "paid", captureVerified: true, paymentTransactions: [transaction] }));
  let order = await saveOrderAdjustment(model, request(), admin);
  order = await saveOrderAdjustment(model, request({ action: "receive", updatedAt: order.updatedAt, requestId: "receipt-000000001" }), admin);
  assert.equal(order.adminReceivedMinor, 70000); assert.equal(orderFinancials(order).receivedMinor, 370000);
  assert.equal(hasVerifiedPayment(order), true); assert.deepEqual(order.paymentTransactions, [transaction]);
  assert.equal(order.totalMinor, 300000);
});

test("older orders without cents or a revision still work", async () => {
  const model = repository(fixture({ totalMinor: undefined, total: 3000.25, paymentRevision: undefined, paymentStatus: "paid" }));
  const order = await saveOrderAdjustment(model, request({ amount: "0.75" }), admin);
  assert.equal(orderFinancials(order).totalMinor, 300100); assert.equal(orderFinancials(order).receivedMinor, 300025);
});

test("server rejects unsupported fields and client-provided audit identity", async () => {
  for (const extra of [{ admin: "fake" }, { totalMinor: 1 }, { note: " " }, { requestId: "$invalid" }, { updatedAt: "bad" }, { action: "delete" }]) {
    await assert.rejects(saveOrderAdjustment(repository(fixture()), request(extra), admin));
  }
});

test("workshop includes revised order total and agreed instructions without changing item prices", async () => {
  const order = await saveOrderAdjustment(repository(fixture()), request(), admin);
  const rows = workshopRows([order], []);
  assert.equal(rows[0].total, 3700); assert.equal(rows[0].lineTotal, 3000);
  assert.match(rows[0].notes, /Art paper inserts/); assert.match(rows[0].payment, /3700.00/);
  assert.match(workshopCsv(rows), /Art paper inserts/);
});

test("a concurrent cancellation or payment review blocks a save even within the same timestamp", async () => {
  for (const change of [{ status: "cancelled" }, { paymentReview: true }, { paymentStatus: "refunded" }]) {
    const model = repository(fixture(), saved => Object.assign(saved, change));
    await assert.rejects(saveOrderAdjustment(model, request(), admin), /order changed/);
    assert.equal(model.value().orderAdjustments.length, 0);
  }
});

test("an unsafe reversal cannot make the revised total negative", async () => {
  const model = repository(fixture());
  let order = await saveOrderAdjustment(model, request(), admin);
  order = await saveOrderAdjustment(model, request({ action: "discount", amount: "3500", updatedAt: order.updatedAt, requestId: "adjustment-00000002" }), admin);
  await assert.rejects(saveOrderAdjustment(model, request({ action: "reverse", amount: undefined, reverses: "adjustment-00000001", updatedAt: order.updatedAt, requestId: "reverse-000000001" }), admin), /revised total/);
  assert.equal(orderFinancials(model.value()).totalMinor, 20000);
});

test("workshop clearly marks reversed instructions so the workshop does not apply them", async () => {
  const model = repository(fixture());
  let order = await saveOrderAdjustment(model, request(), admin);
  order = await saveOrderAdjustment(model, request({ action: "reverse", amount: undefined, reverses: "adjustment-00000001", updatedAt: order.updatedAt, requestId: "reverse-000000001", note: "Inserts cancelled" }), admin);
  const [row] = workshopRows([order], []);
  assert.equal(row.total, 3000); assert.match(row.notes, /REVERSED — do not apply/);
});
