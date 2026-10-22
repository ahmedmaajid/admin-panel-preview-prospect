# Checkout and manual PayHere reconciliation

This update uses existing MongoDB, Upstash rate limits, PayHere Checkout and Resend. It adds no Retrieval API, cron, paid service or external worker. It is not a claim of production certification. Sandbox tests and the activation steps below remain release requirements.

## Activate safely

1. Keep `PAYHERE_MODE=sandbox`. Set `CHECKOUT_MAINTENANCE=true` in the server environment and restart Next.js. This blocks new checkout/payment creation while keeping signed notifications available. Avoid admin/catalogue writes during the backup.
2. Take an encrypted database backup and perform the isolated restore drill in `database-backup-recovery.md`. MongoDB Database Tools, 7-Zip, protected off-machine storage and a separate restore-test database are external operator setup; no live backup/restore has been performed by this code change.
3. Run `node scripts/setup-checkout.mjs --check` for a read-only report. After the backup, run `node scripts/setup-checkout.mjs --apply --backup-confirmed`. It adds unique indexes and maps existing attempts; it never drops indexes, renames existing references, deletes orders or resets payment status. Multiple legacy unresolved orders belonging to the same owner are held for investigation.
4. Restart Next.js after the schema change. The application fails closed if a cached development model would discard the new fields or critical payment indexes are absent. Existing `CP...` gateway callbacks continue mapping to their original order.
5. Review legacy conflicts in admin, clear maintenance mode, restart, and complete the sandbox checklist below. Do not enable live payments until that verification is complete. No code has been committed, pushed or deployed by these changes.

## Payment and order model

The internal random `orderId` and owner-cookie access boundary are unchanged. New orders get a server-allocated readable `orderReference`, e.g. `CP-2026-000125`. Counter increments and unique indexes tolerate concurrent allocations; gaps are intentional. Legacy customer references remain readable as originally issued.

An order contains payment attempts, each with a unique gateway reference, fixed amount/currency and quote snapshot. A terminal failed/cancelled attempt can be retried on the same order after server repricing and explicit quote acceptance. Popup dismissal keeps checkout details and never changes financial state. A pending attempt can be followed by a new attempt through the deliberate Try payment again action. The page advises customers who submitted payment to check its status and wait or contact support if their bank shows a charge or approval. There is no risk-acceptance checkbox. The existing internal acknowledgement flag names the current attempt and records the retry action; it is not proof of failure or a guarantee against another charge. Authorized payments and investigation holds cannot use this retry. Maximum server-issued attempts per order: 10; further attempts require support.

Identical purchases in separate tabs share an owner-bound active checkout key, enforced by a unique index. There is no browser-wide payment lock: different purchases can proceed independently. A similar previous purchase prompts Resume previous order or Start a new purchase, with a warning that both purchases could be charged. Explicit new purchases get a separate identity derived from the previous order reference; concurrent requests for that same choice deduplicate without modifying the previous order. Each payment start checks the order revision, so two tabs acknowledging the same attempt cannot both issue its successor. The old owner-lock index may remain installed but is no longer used; this recovery update requires no migration.

Acknowledged unknown retries accept a real duplicate-charge risk; neither popup dismissal nor an absent Retrieval API result proves a payment cannot complete later. All earlier attempts remain unresolved until verified evidence arrives. A successful charge with another uncertain attempt still holds fulfilment for investigation, and two successful charges are retained and flagged. Explicitly separate purchases are separate orders, not duplicate attempts on one order, and may both be paid and fulfilled. Do not describe this choice as a guarantee against double payment.

The server validates the catalogue and calculates integer LKR cents, including the separately confirmed name-plus-foiling charges. No coupons or separate tax calculation are invented. A customer must accept the server total and quote version; a changed estimate takes them to the saved order's current breakdown before payment opens. Quote expiry controls starting payment, not the deadline for a payment already in progress.

Gateway metadata contains the readable attempt reference, bounded product names, stable product codes, quantities and server unit amounts. Delivery/order extras are explicit lines and their sum must match the signed total. Personalisation text, cover PDF URLs, customer notes and secrets are excluded. Published PayHere docs do not specify comprehensive field-length or dashboard-display guarantees; the chosen conservative limits and dashboard appearance need sandbox verification.

## Notifications, history and reversal handling

The existing checksum, merchant, environment, exact amount, currency and attempt mapping checks remain mandatory. Browser callbacks never mark paid. A single compare-and-swap MongoDB update stores payment state, transaction/event history and pending email events. Duplicate/concurrent callbacks cannot enqueue a second normal email pair. Financial event history is no longer sliced to 50 entries; previously removed historical entries cannot be reconstructed by migration.

Every successful transaction is retained. Multiple captures, success after a failed attempt, payment for an earlier changed quote, reused references and chargebacks hold fulfilment and enqueue a deduplicated admin investigation alert. A late matching webhook corroborates manual verification without duplicating money or emails. Refunds/chargebacks cannot be overwritten by stale success, and stale pending cannot reopen a terminal failed attempt.

**Checkout confirmation:** This integration uses ordinary PayHere Checkout through `startPayment`, not `authorize`. Following PayHere's Checkout contract, an exactly matched, checksum-verified successful server notification confirms payment and sets `captureVerified` without an administrator step. Explicit authorization-only observations never do so. Conflicts and uncertain payments remain blocked; dashboard reconciliation handles missing notifications and exceptional cases. Browser completion/dismissal never confirms money. Older records without the new verification flag remain available for manual reconciliation; migration does not invent verification evidence.

Recorded financial data remains in the order document for atomic consistency. Monitor document growth as volume increases; an unusually high transaction count must be investigated rather than discarded. This design is for a small shop, not a high-volume payment ledger service.

## Administrator workflow

Use Orders → payment filters / investigation filters → View details → Investigate in PayHere. The list is paginated; searching includes readable references, gateway attempts and PayHere payment numbers. Review uncertain payments daily, and before releasing fulfilment. The 15-minute filter is an investigation threshold, not an automatic cancellation.

Open the transaction directly in the correct merchant dashboard and match environment, attempt reference, exact gross amount and currency. Check every related attempt. Enter the provider payment number, transaction time and evidence notes; select Completed only if capture/receipt is verified, not authorization. Type the Colour Press reference, check the verification declarations and re-enter the active admin password. State updates check the current order revision and reference uniqueness. Actor, time, evidence, outcome and source (`manual_dashboard`) are preserved.

Unknown/no record means unresolved; it does not prove a retry is safe. The customer acknowledgement described above accepts that remaining risk without recording failure. A customer screenshot is not proof. Partial refunds stay under investigation; the Full refund action requires the original captured transaction and original gross amount. A duplicate case can be cleared only after all extra captures have verified full refunds, no attempt remains uncertain, and the remaining captured amount matches the quote. No action automatically makes a capture or refund at PayHere, and no action automatically ships an order.

After a lost notification, an admin may record an exact matched Completed payment through this workflow. This is a trusted human attestation, not a fabricated webhook signature. Matching later notifications do not duplicate confirmation. Conflicting later evidence restores the review hold and alerts the admin.

## Email lifecycle

Pending notifications are saved with the business change before any provider call. `next/server`'s `after` schedules a bounded post-response send, so Resend latency does not block PayHere's acknowledgement. It is not a durable worker: runtime interruption can leave pending/sending events, visible for manual Send/Retry. Saved payloads, MongoDB leases and Resend idempotency keys remain in use. Expired uncertain sends require provider investigation rather than blind retry. No automatic recurring retry is configured.

## Verification and limitations

`npm test` runs input, origin, pricing, attempt/recovery, manual evidence, transition and concurrent persistence-policy tests. `npm run test:payments:db` exercises real MongoDB indexes and concurrent updates using uniquely named temporary `checkout_test_...` collections. It never changes live order/catalogue records, sends payments or dispatches emails; the temporary collections are removed afterward. Sandbox mode is mandatory.

Real PayHere browser tests are still required: Buy Now/cart, card success/failure, immediate dismissal, dismissal after submission, refresh, two tabs, price changes, missing/delayed callbacks and manual capture verification followed by a late webhook. Verify item fields and exact dashboard status labels, normal/review emails, receipt download and mobile form usability. Database integration tests do not substitute for those provider/browser tests.

Manual operations have no unattended guarantee: if no one reviews the worklist or backup schedule, unresolved money and failed notifications can remain unnoticed. Retrieval API, automated reconciliation and refunds are deferred. Live enablement still requires the client merchant account/approved domain, live secret, deliberate `PAYHERE_LIVE_ENABLED=true` and merchant-specific `PAYHERE_MAX_AMOUNT_LKR`. Secrets remain server-side.
