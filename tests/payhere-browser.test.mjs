import test from "node:test";
import assert from "node:assert/strict";
import { openPayHere } from "../src/lib/payhere-browser.js";

test("popup dismissal invokes only the dismissal callback and leaves financial confirmation to the server", () => {
  const original = globalThis.window;
  const events = [];
  let request;
  const sdk = { startPayment: (fields) => { request = fields; } };
  globalThis.window = { payhere: sdk };
  try {
    openPayHere({ order_id: "CP-2030-000001-A01", sandbox: true, return_url: "/receipt", cancel_url: "/receipt" }, {
      onComplete: () => events.push("complete"),
      onDismiss: () => events.push("dismiss"),
      onError: () => events.push("error"),
    });
    assert.equal(request.order_id, "CP-2030-000001-A01");
    assert.equal(request.return_url, undefined);
    assert.equal(request.cancel_url, undefined);
    sdk.onDismissed();
    assert.deepEqual(events, ["dismiss"]);
    sdk.onCompleted();
    assert.deepEqual(events, ["dismiss", "complete"]);
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  }
});
