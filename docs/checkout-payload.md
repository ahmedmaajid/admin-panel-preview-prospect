# Checkout payload

`buildCheckoutPayload({ items, orderAddons, form })` in `src/lib/checkout-inputs.js`
returns `{ errors, payload }`. A validation failure returns field errors and a null payload.

The `pay()` function in `CheckoutView.js` posts the validated payload directly to
`POST /api/orders/create` as JSON. No backend endpoint is implemented here.

Return a 2xx JSON response with `{ "orderId": "CP..." }` after saving the unpaid order.
For an error, return a non-2xx status with `{ "message": "Customer-friendly error" }`.
The frontend shows errors, blocks concurrent submissions, and disables resubmission
after the order is saved. It does not mark an order paid or open PayHere yet.

The request includes an `Idempotency-Key` header. The same body uses the same key
on retry; changing the body generates a new key. The backend must honour this key
to prevent duplicate orders when a successful response is lost during a network error.

## Body fields

- `currency`: `LKR`; `paymentMethod`: `payhere`.
- `customer`: first name, last name, normalized phone, email, optional company.
- `fulfilment`: `method` (`delivery` or `pickup`), `areaId`, and an address or null for pickup.
- `billingAddress`: separate billing address, or null.
- `gift`: `isGift` and optional message; `note`: optional delivery note.
- `items`: product slug, quantity, selection, personalisation, add-on slugs, design filename, item note.
- `orderAddOnSlugs`: order-wide extras selected in checkout.

Addresses contain `line1`, `city`, `district`, `postalCode` and `country` (`LK`).
Item `selection` contains existing display labels for `cover`, `colour`, `binding`
and `pages`. Personalisation contains `name`, `initials`, `font`, `placement` and `foil`.
Selections may be empty for products added directly from a card; the backend must
resolve its documented defaults or return a validation error for a missing choice.
`designFileName` is only a filename, not an uploaded file or a trusted URL. A real
upload service and stored file reference are still needed for customer artwork.

Phones accept common local/international mobile formats and normalize to `+947XXXXXXXX`.
Email cleanup trims surrounding whitespace and lowercases the domain, preserving
the local part. Text cleanup preserves Unicode and punctuation; values must be
rendered as plain text, never injected as HTML.

## Backend responsibilities

Repeat validation on the server. Load products and prices from trusted data,
validate all selections, add-ons and quantities, and calculate the total and delivery
fee there. The frontend sends no authoritative price, total, payment status or card
details. Save an unpaid order before starting PayHere; only a verified server
notification may mark it paid. No endpoint, payment processing or email is implemented here.
