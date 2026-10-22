import test from "node:test";
import assert from "node:assert/strict";
import { orderEmail } from "../src/lib/email/templates.js";

test("templates escape customer content and mark sandbox messages", () => {
  const email = orderEmail({ orderId: "CP123", paymentMode: "sandbox" }, { kind: "cancelled", reason: '<script>alert("x")</script>' });
  assert.match(email.subject, /Sandbox/);
  assert.doesNotMatch(email.html, /<script>/);
  assert.match(email.html, /&lt;script&gt;/);
  assert.doesNotMatch(email.text, /refund immediately/i);
});

test("unknown event types cannot create an email", () => {
  assert.throws(() => orderEmail({ orderId: "CP123" }, { kind: "unknown" }));
});
import { emailDisplayState } from "../src/lib/email/state.js";

test("email states prevent retries after sent or an uncertain expired attempt", () => {
  const now = Date.parse("2026-10-21T12:00:00Z");
  assert.equal(emailDisplayState({ state: "sent", firstAttemptAt: "2026-10-01T00:00:00Z" }, now), "sent");
  assert.equal(emailDisplayState({ state: "failed", firstAttemptAt: "2026-10-21T11:00:00Z" }, now), "failed");
  assert.equal(emailDisplayState({ state: "failed", firstAttemptAt: "2026-10-20T12:00:00Z" }, now), "review");
  assert.equal(emailDisplayState({ state: "sending", leaseUntil: "2026-10-21T12:01:00Z" }, now), "sending");
  assert.equal(emailDisplayState({ state: "sending", leaseUntil: "2026-10-21T11:59:00Z" }, now), "pending");
});
