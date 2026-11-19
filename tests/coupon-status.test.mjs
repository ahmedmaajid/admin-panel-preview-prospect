import test from "node:test";
import assert from "node:assert/strict";
import { couponStatus } from "../src/lib/coupon-status.js";

const now = new Date("2026-11-19T12:00:00Z");

test("admin coupon status labels distinguish lifecycle states and legacy records", () => {
  for (const status of ["active", "reserved", "redeemed", "expired", "cancelled"]) {
    assert.equal(couponStatus({ status }, now), status);
  }
  assert.equal(couponStatus({}), "legacy");
  assert.equal(couponStatus({ status: "unknown" }), "legacy");
  assert.equal(couponStatus({ status: "active", expiresAt: new Date("2026-11-19T11:59:59Z") }, now), "expired");
  assert.equal(couponStatus({ status: "active", expiresAt: new Date("2026-11-19T12:00:01Z") }, now), "active");
});
