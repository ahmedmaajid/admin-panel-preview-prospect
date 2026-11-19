# Coupon document migration

The coupon migration is an explicit one-time operation. It does not run when an API route or admin page is opened. It never deletes coupons, regenerates codes, changes order records, or modifies other collections.

## Before running it

The current local `.env.local` is configured with the production MongoDB URI. Do not run the write command against that configuration until the dry-run report has been reviewed and production migration is intentionally approved. Prefer first running against a database copy or a separately configured URI.

The migration reads coupons and order coupon snapshots. It only writes coupon documents that need migration or a safe `isActive` consistency repair. It preserves `_id`, `code`, discount fields, expiry/start dates, creation dates, and all other existing fields.

## Dry run

From the repository root:

```powershell
npm run migrate:coupons
```

Dry-run is the default. The report lists planned updates, resulting status counts, and records needing manual review. It performs no database writes.

## Apply

After reviewing the dry-run output and confirming the selected database:

```powershell
npm run migrate:coupons -- --apply
```

The script reports matched and modified documents. A subsequent dry run should report zero planned updates for successfully migrated records. Any record reported for manual review remains unchanged unless the report explicitly says it was conservatively marked Redeemed because successful historical orders prove it was used.

## How historical status is determined

- A matching WhatsApp order that was not cancelled, or a paid PayHere order, proves prior use. Current checkout PayHere orders additionally require verified capture and no payment review. Verified use marks the coupon Redeemed and inactive.
- More than one successful order reference still marks the code Redeemed to prevent reuse, but is reported for manual review. No single associated order is selected when there are multiple.
- A matching unresolved PayHere attempt or payment-review order is left untouched for manual review.
- Otherwise, a past expiry makes the code Expired. A safely unused legacy code becomes Active regardless of its old `isActive` toggle, which represented admin availability rather than redemption.
- Existing recognized statuses are retained. `status` is canonical; `isActive` is maintained as its compatibility mirror (`true` for Active/Reserved and `false` for Redeemed/Expired/Cancelled).
- Normalized-code collisions and records missing reliable code, discount, or availability fields are left untouched and reported.
