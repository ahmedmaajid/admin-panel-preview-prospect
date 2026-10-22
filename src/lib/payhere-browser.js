// PayHere's hosted iframe owns all card fields. This callback is only a UI signal;
// the verified server-to-server notification remains the source of payment truth.
export function openPayHere(fields, { onComplete, onDismiss, onError }) {
  const sdk = window.payhere;
  if (!sdk || typeof sdk.startPayment !== "function") throw new Error("Secure payment is still loading. Please try again.");
  sdk.onCompleted = onComplete;
  sdk.onDismissed = onDismiss;
  sdk.onError = onError;
  sdk.startPayment({ ...fields, sandbox: fields.sandbox === true, return_url: undefined, cancel_url: undefined });
}
