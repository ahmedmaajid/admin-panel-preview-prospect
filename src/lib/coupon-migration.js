import { normalizeCouponCode } from "./coupon.js";

const VALID_STATUSES = new Set(["active", "reserved", "redeemed", "expired", "cancelled"]);
const STATUS_ACTIVE = new Set(["active", "reserved"]);
const LIFECYCLE_DEFAULTS = {
  customerName: "",
  customerPhone: "",
  redeemedAt: null,
  redeemedOrderId: null,
  reservedOrderId: null,
  reservationExpiresAt: null,
};

function isSuccessfulUse(order) {
  if (order.paymentStatus === "paid") {
    if (order.channel === "whatsapp") return true;
    // Current checkout orders require verified capture. Older records predate
    // captureVerified, and their paid state was set only by the PayHere notify.
    return order.checkoutVersion !== 2 || (order.captureVerified === true && order.paymentReview !== true);
  }
  return order.channel === "whatsapp" && order.status !== "cancelled" && !["failed", "cancelled"].includes(order.paymentStatus);
}

function isPaymentInFlight(order) {
  return order.channel !== "whatsapp" &&
    ["pending", "authorized"].includes(order.paymentStatus) &&
    Boolean(order.paymentStartedAt);
}

function referencesCoupon(order, coupon, normalizedCode) {
  const reference = order.coupon;
  if (!reference) return false;
  return (reference.couponId && String(reference.couponId) === String(coupon._id)) ||
    (normalizeCouponCode(reference.code) && normalizeCouponCode(reference.code) === normalizedCode);
}

function orderedAt(order) {
  const date = order.paidAt || order.createdAt;
  return date && Number.isFinite(new Date(date).getTime()) ? new Date(date) : null;
}

/**
 * Build a conservative, repeatable migration plan without writing to MongoDB.
 * Coupon status is the lifecycle source of truth; isActive is its compatibility
 * mirror for checkout and older admin consumers.
 */
export function planCouponMigration(coupons, orders, now = new Date()) {
  const normalizedCodes = new Map();
  for (const coupon of coupons) {
    const normalizedCode = normalizeCouponCode(coupon.code);
    if (!normalizedCode) continue;
    const ids = normalizedCodes.get(normalizedCode) || [];
    ids.push(String(coupon._id));
    normalizedCodes.set(normalizedCode, ids);
  }

  const updates = [];
  const review = [];
  const counts = { active: 0, reserved: 0, redeemed: 0, expired: 0, cancelled: 0, unchanged: 0 };

  for (const coupon of coupons) {
    const id = String(coupon._id);
    const normalizedCode = normalizeCouponCode(coupon.code);
    const needsCode = coupon.normalizedCode !== normalizedCode;
    const needsStatus = typeof coupon.status !== "string" || !coupon.status;
    const needsDefaults = Object.keys(LIFECYCLE_DEFAULTS).some(key => !(key in coupon));
    const statusKnown = VALID_STATUSES.has(coupon.status);
    const expectedActive = statusKnown ? STATUS_ACTIVE.has(coupon.status) : null;
    const activeMismatch = statusKnown && typeof coupon.isActive === "boolean" && coupon.isActive !== expectedActive;
    const needsActiveMirror = statusKnown && typeof coupon.isActive !== "boolean";

    if (!needsCode && !needsStatus && !needsDefaults && !activeMismatch && !needsActiveMirror) {
      counts.unchanged++;
      continue;
    }
    if (!normalizedCode || !["fixed", "percentage"].includes(coupon.discountType) || !Number.isFinite(coupon.discountValue)) {
      review.push({ id, code: coupon.code || "", reason: "Missing or invalid code/discount fields." });
      continue;
    }
    if ((normalizedCodes.get(normalizedCode) || []).length > 1) {
      review.push({ id, code: coupon.code, reason: "Another coupon has the same normalized code; migration skipped to avoid a duplicate." });
      continue;
    }
    if (coupon.status && !statusKnown) {
      review.push({ id, code: coupon.code, reason: `Unrecognized status '${coupon.status}'.` });
      continue;
    }
    if (needsStatus && (coupon.reservedOrderId || coupon.reservationExpiresAt)) {
      review.push({ id, code: coupon.code, reason: "Reservation data exists without a status; left unchanged for manual review." });
      continue;
    }
    if (coupon.status === "reserved" && (!coupon.reservedOrderId || !coupon.reservationExpiresAt || !Number.isFinite(new Date(coupon.reservationExpiresAt).getTime()))) {
      review.push({ id, code: coupon.code, reason: "Reserved status is missing a valid reservation owner or expiry; left unchanged." });
      continue;
    }

    const set = {};
    if (needsCode) set.normalizedCode = normalizedCode;
    for (const [key, value] of Object.entries(LIFECYCLE_DEFAULTS)) {
      if (!(key in coupon)) set[key] = value;
    }
    for (const key of ["startsAt", "expiresAt", "minimumOrderAmount"]) {
      if (!(key in coupon)) set[key] = null;
    }

    if (needsStatus) {
      if (typeof coupon.isActive !== "boolean") {
        review.push({ id, code: coupon.code, reason: "No status or isActive value; availability cannot be inferred safely." });
        continue;
      }
      const uses = orders.filter(order => referencesCoupon(order, coupon, normalizedCode));
      const successful = uses.filter(isSuccessfulUse).sort((a, b) => (orderedAt(a)?.getTime() || 0) - (orderedAt(b)?.getTime() || 0));
      const unresolved = uses.filter(isPaymentInFlight);
      const expiresAt = coupon.expiresAt ? new Date(coupon.expiresAt) : null;
      const startsAt = coupon.startsAt ? new Date(coupon.startsAt) : null;
      if ((expiresAt && !Number.isFinite(expiresAt.getTime())) || (startsAt && !Number.isFinite(startsAt.getTime())) ||
        (coupon.minimumOrderAmount != null && (!Number.isFinite(coupon.minimumOrderAmount) || coupon.minimumOrderAmount < 0)) ||
        (coupon.discountType === "fixed" && (!Number.isSafeInteger(coupon.discountValue) || coupon.discountValue <= 0)) ||
        (coupon.discountType === "percentage" && (coupon.discountValue <= 0 || coupon.discountValue > 100 || Math.round(coupon.discountValue * 100) !== coupon.discountValue * 100))) {
        review.push({ id, code: coupon.code, reason: "Date or discount fields are invalid; left unchanged for review." });
        continue;
      }

      if (successful.length) {
        set.status = "redeemed";
        set.isActive = false;
        const firstUse = orderedAt(successful[0]);
        if (firstUse && coupon.redeemedAt == null) set.redeemedAt = firstUse;
        if (successful.length === 1 && coupon.redeemedOrderId == null) set.redeemedOrderId = successful[0]._id;
        if (successful.length > 1) {
          review.push({ id, code: coupon.code, reason: `Marked redeemed conservatively; ${successful.length} successful historical orders reference this code. Verify the associated order manually.` });
        }
      } else if (unresolved.length || uses.some(order => order.paymentReview === true)) {
        review.push({ id, code: coupon.code, reason: "A matching order has an unresolved payment or review state; coupon left unchanged." });
        continue;
      } else if (expiresAt && expiresAt <= now) {
        set.status = "expired";
        set.isActive = false;
      } else {
        // Legacy isActive was an admin availability switch, not a redemption
        // signal. The requested migration makes every safely classifiable,
        // unused legacy code available; only evidence of a successful use,
        // expiry, or an unresolved payment can prevent activation.
        set.status = "active";
        set.isActive = true;
      }
    } else if (statusKnown) {
      // Existing status is authoritative. Repair only its compatibility mirror.
      if (activeMismatch || needsActiveMirror) set.isActive = expectedActive;
    }

    const resultStatus = set.status || coupon.status;
    if (set.status) counts[resultStatus]++;
    if (Object.keys(set).length) {
      const filter = { _id: coupon._id };
      if (needsStatus) filter.$or = [{ status: { $exists: false } }, { status: null }];
      else filter.status = coupon.status;
      updates.push({ id, code: coupon.code, status: resultStatus, set, filter });
    }
  }

  return { updates, review, counts };
}
