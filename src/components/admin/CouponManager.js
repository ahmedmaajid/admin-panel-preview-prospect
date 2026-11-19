"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { couponStatus } from "@/lib/coupon-status";

const base = "/api/admin/coupons";
const input =
  "mt-1 min-h-10 w-full rounded-sm bg-neutral-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500/30";
const lkr = (value) => `LKR ${Number(value || 0).toLocaleString("en-LK")}`;
const blank = () => ({
  code: "",
  discountType: "fixed",
  discountValue: "",
  minimumOrderAmount: "",
  expiresAt: "",
});
async function request(url, options = {}) {
  const response = await adminFetch(url, { cache: "no-store", ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.message || "Could not complete the request.");
  return data;
}
function statusOf(coupon) {
  return couponStatus(coupon);
}
export default function CouponManager() {
  const [coupons, setCoupons] = useState([]),
    [count, setCount] = useState(0);
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("all"),
    [page, setPage] = useState(1);
  const [draft, setDraft] = useState(blank),
    [creating, setCreating] = useState(false),
    [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [issuedCode, setIssuedCode] = useState(""),
    [detail, setDetail] = useState(null);
  async function refresh() {
    const params = new URLSearchParams({ q: query, page: String(page), status });
    const data = await request(`${base}?${params}`);
    setCoupons(data.coupons || []);
    setCount(data.count || 0);
    setError("");
  }
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ q: query, page: String(page), status });
    request(`${base}?${params}`, { signal: controller.signal })
      .then((data) => {
        setCoupons(data.coupons || []);
        setCount(data.count || 0);
        setError("");
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, page, status]);
  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    setIssuedCode("");
    try {
      const data = await request(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          expiresAt: draft.expiresAt
            ? new Date(draft.expiresAt).toISOString()
            : null,
        }),
      });
      setIssuedCode(data.coupon.code);
      setNotice("Shared coupon created. Anyone can use it once.");
      setDraft(blank);
      setCreating(false);
      if (page !== 1) setPage(1);
      else {
        setLoading(true);
        await refresh();
        setLoading(false);
      }
    } catch (err) {
      setError(err.message);
      setLoading(false);
    } finally {
      setBusy(false);
    }
  }
  async function cancel(coupon) {
    if (
      !window.confirm(
        `Cancel ${coupon.code}? This only works while it is active.`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await request(`${base}/${encodeURIComponent(coupon._id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      setNotice(`${coupon.code} was cancelled.`);
      setLoading(true);
      await refresh();
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    } finally {
      setBusy(false);
    }
  }
  async function open(coupon) {
    setDetail({ coupon, loading: true });
    try {
      setDetail({
        ...(await request(`${base}/${encodeURIComponent(coupon._id)}`)),
        loading: false,
      });
    } catch (err) {
      setDetail({ coupon, error: err.message });
    }
  }
  const pageCount = Math.max(1, Math.ceil(count / 25));
  return (
    <div className="mt-1 space-y-1">
      <section className="rounded-sm bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-medium">Coupons</h2>
            <p className="mt-1 max-w-2xl text-sm text-neutral-500">
              Create shareable promo codes. Anyone can use a code, but it is
              reserved during checkout and can be redeemed only once in total.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreating((v) => !v);
              setDraft(blank());
              setError("");
            }}
            className="min-h-9 rounded-sm bg-blue-600 px-3 text-sm text-white"
          >
            {creating ? "Close" : "New coupon"}
          </button>
        </div>
        <div className="mt-3 rounded-sm bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600">
          <strong className="font-medium text-neutral-800">Status guide</strong>
          <ul className="mt-2 space-y-1">
            <li><strong className="font-medium text-neutral-800">Active:</strong> Available to share and redeem.</li>
            <li><strong className="font-medium text-neutral-800">Reserved:</strong> Temporarily held during checkout.</li>
            <li><strong className="font-medium text-neutral-800">Redeemed:</strong> Successfully used and permanently unavailable.</li>
            <li><strong className="font-medium text-neutral-800">Expired:</strong> The expiry date has passed.</li>
            <li><strong className="font-medium text-neutral-800">Cancelled:</strong> Disabled by an administrator.</li>
            <li><strong className="font-medium text-neutral-800">Legacy:</strong> An older record without lifecycle tracking; unavailable at checkout.</li>
          </ul>
        </div>
        {creating && (
          <form
            onSubmit={create}
            className="mt-4 grid gap-3 rounded-sm border border-neutral-200 p-4 md:grid-cols-2"
          >
            <h3 className="font-medium md:col-span-2">Create shared coupon</h3>
            <label className="block text-sm md:col-span-2">
              Coupon code (optional)
              <input
                maxLength={40}
                value={draft.code}
                onChange={(e) =>
                  setDraft((v) => ({
                    ...v,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                className={input}
                placeholder="Generated securely when created"
              />
              <span className="mt-1 block text-xs text-neutral-500">
                Leave blank for a random code. Share it with customers; it will
                work once total.
              </span>
            </label>
            <label className="block text-sm">
              Discount type
              <select
                value={draft.discountType}
                onChange={(e) =>
                  setDraft((v) => ({ ...v, discountType: e.target.value }))
                }
                className={input}
              >
                <option value="fixed">Fixed amount</option>
                <option value="percentage">Percentage</option>
              </select>
            </label>
            <label className="block text-sm">
              {draft.discountType === "fixed"
                ? "Discount amount (LKR)"
                : "Discount percentage"}
              <input
                required
                type="number"
                min={draft.discountType === "fixed" ? 1 : 0.01}
                max={draft.discountType === "fixed" ? 10000000 : 100}
                step={draft.discountType === "fixed" ? 1 : 0.01}
                value={draft.discountValue}
                onChange={(e) =>
                  setDraft((v) => ({ ...v, discountValue: e.target.value }))
                }
                className={input}
              />
            </label>
            <label className="block text-sm">
              Minimum merchandise subtotal (LKR, optional)
              <input
                type="number"
                min="0"
                step="1"
                value={draft.minimumOrderAmount}
                onChange={(e) =>
                  setDraft((v) => ({
                    ...v,
                    minimumOrderAmount: e.target.value,
                  }))
                }
                className={input}
              />
              <span className="mt-1 block text-xs text-neutral-500">
                Delivery and add-ons are excluded.
              </span>
            </label>
            <label className="block text-sm">
              Expiry date (optional)
              <input
                type="datetime-local"
                value={draft.expiresAt}
                onChange={(e) =>
                  setDraft((v) => ({ ...v, expiresAt: e.target.value }))
                }
                className={input}
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="min-h-9 w-fit rounded-sm bg-blue-600 px-4 text-sm text-white disabled:opacity-50"
            >
              {busy ? "Creating..." : "Create coupon"}
            </button>
          </form>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="coupon-search">
            Search coupons
          </label>
          <input
            id="coupon-search"
            value={query}
            onChange={(e) => {
              setLoading(true);
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search coupon code"
            className="min-h-10 min-w-56 flex-1 rounded-sm bg-neutral-100 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/30"
          />
          <label className="sr-only" htmlFor="coupon-status">
            Filter coupon status
          </label>
          <select
            id="coupon-status"
            value={status}
            onChange={(e) => {
              setLoading(true);
              setStatus(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-sm bg-neutral-100 px-3 text-sm"
          >
            <option value="all">All statuses</option>
            {[
              "active",
              "reserved",
              "redeemed",
              "expired",
              "cancelled",
              "legacy",
            ].map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-sm bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mt-3 rounded-sm bg-green-50 p-3 text-sm text-green-800"
          >
            {notice}
            {issuedCode && (
              <strong className="ml-2 select-all">{issuedCode}</strong>
            )}
          </p>
        )}
        {loading ? (
          <p role="status" className="mt-5 p-5 text-sm text-neutral-500">
            Loading coupons...
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="py-3 pr-3 font-medium">Code</th>
                  <th className="px-3 py-3 font-medium">Discount</th>
                  <th className="px-3 py-3 font-medium">Expiry</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Redeemed</th>
                  <th className="py-3 pl-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {coupons.map((c) => {
                  const s = statusOf(c);
                  return (
                    <tr key={c._id}>
                      <td className="py-3 pr-3">
                        <strong className="block font-medium">{c.code}</strong>
                        <span className="text-xs text-neutral-500">
                          {s === "legacy"
                            ? "Legacy record - unavailable at checkout"
                            : "Shared - one use total"}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {c.discountType === "fixed"
                          ? `${lkr(c.discountValue)} off`
                          : `${c.discountValue}% off`}
                        {c.minimumOrderAmount != null && (
                          <span className="block text-xs text-neutral-500">
                            Min. {lkr(c.minimumOrderAmount)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-neutral-600">
                        {c.expiresAt
                          ? new Date(c.expiresAt).toLocaleDateString("en-LK")
                          : "No expiry"}
                      </td>
                      <td className="px-3 py-3">
                        <span className="capitalize">{s}</span>
                      </td>
                      <td className="px-3 py-3 text-neutral-600">
                        {c.redeemedAt
                          ? new Date(c.redeemedAt).toLocaleDateString("en-LK")
                          : "-"}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => open(c)}
                          className="min-h-8 px-2 underline"
                        >
                          Details
                        </button>
                        {s === "active" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => cancel(c)}
                            className="min-h-8 px-2 text-red-700 underline disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {coupons.length === 0 && (
              <p className="rounded-sm bg-neutral-50 p-5 text-sm text-neutral-500">
                No coupons match this filter.
              </p>
            )}
          </div>
        )}
        {!loading && pageCount > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 text-sm">
            <span className="text-neutral-500">
              Page {page} of {pageCount}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => { setLoading(true); setPage((v) => v - 1); }}
                className="min-h-9 rounded-sm bg-neutral-100 px-3 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pageCount}
                onClick={() => { setLoading(true); setPage((v) => v + 1); }}
                className="min-h-9 rounded-sm bg-neutral-100 px-3 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
      {detail && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/30"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetail(null);
          }}
        >
          <aside
            className="h-full w-full max-w-lg overflow-y-auto bg-white p-5 shadow-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="coupon-detail-title"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 id="coupon-detail-title" className="text-lg font-medium">
                  Coupon details
                </h2>
                <p className="mt-1 select-all text-sm text-neutral-600">
                  {detail.coupon.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="min-h-9 px-2 text-sm underline"
              >
                Close
              </button>
            </div>
            {detail.loading ? (
              <p className="mt-5 text-sm text-neutral-500">Loading...</p>
            ) : detail.error ? (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {detail.error}
              </p>
            ) : (
              <>
                <dl className="mt-5 grid grid-cols-[130px_1fr] gap-x-3 gap-y-2 text-sm">
                  <dt className="text-neutral-500">Status</dt>
                  <dd className="capitalize">{statusOf(detail.coupon)}</dd>
                  <dt className="text-neutral-500">Availability</dt>
                  <dd>
                    {statusOf(detail.coupon) === "legacy"
                      ? "Legacy record; unavailable at checkout"
                      : "Shareable; one redemption total"}
                  </dd>
                  <dt className="text-neutral-500">Discount</dt>
                  <dd>
                    {detail.coupon.discountType === "fixed"
                      ? `${lkr(detail.coupon.discountValue)} off`
                      : `${detail.coupon.discountValue}% off`}
                  </dd>
                  <dt className="text-neutral-500">Minimum subtotal</dt>
                  <dd>
                    {detail.coupon.minimumOrderAmount == null
                      ? "None"
                      : lkr(detail.coupon.minimumOrderAmount)}
                  </dd>
                  <dt className="text-neutral-500">Issued</dt>
                  <dd>
                    {detail.coupon.createdAt
                      ? new Date(detail.coupon.createdAt).toLocaleString(
                          "en-LK",
                        )
                      : "-"}
                  </dd>
                  <dt className="text-neutral-500">Expires</dt>
                  <dd>
                    {detail.coupon.expiresAt
                      ? new Date(detail.coupon.expiresAt).toLocaleString(
                          "en-LK",
                        )
                      : "No expiry"}
                  </dd>
                  <dt className="text-neutral-500">Redeemed</dt>
                  <dd>
                    {detail.coupon.redeemedAt
                      ? new Date(detail.coupon.redeemedAt).toLocaleString(
                          "en-LK",
                        )
                      : "-"}
                  </dd>
                </dl>
                <div className="mt-5 rounded-sm bg-neutral-50 p-4">
                  <h3 className="font-medium">Associated order</h3>
                  {detail.order ? (
                    <p className="mt-2 text-sm">
                      {detail.order.orderReference || detail.order.orderId}
                      <span className="block text-neutral-500">
                        {detail.order.createdAt
                          ? new Date(detail.order.createdAt).toLocaleString(
                              "en-LK",
                            )
                          : ""}{" "}
                        - {detail.order.paymentStatus || "payment pending"} -{" "}
                        {lkr((detail.order.totalMinor || 0) / 100)}
                      </span>
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-neutral-500">
                      No order has redeemed or reserved this coupon.
                    </p>
                  )}
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
