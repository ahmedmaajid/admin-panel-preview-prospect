# Order email configuration

Set `RESEND_API_KEY`, `EMAIL_FROM` (a sender on a Resend-verified domain), and `ORDER_NOTIFICATION_EMAIL` in the server environment. Do not commit their values. Resend's test sender has recipient restrictions until a domain is verified.

Verified PayHere payments record a customer receipt and admin alert. Processing, shipping, delivery and cancellation record customer notifications. Cancellation requires a reason; payment reconciliation rules still apply. Sandbox emails are marked as tests.

Each notification is recorded atomically with the payment or status change. Next.js `after` attempts sending after the response, using the supported serverless lifetime extension rather than an unawaited promise. An email failure does not undo the business change or delay PayHere's acknowledgement. This is not a durable worker: interruption can leave a pending or expired in-flight notification; an admin must check order details and use Send/Retry Email. No recurring retries or cron are configured. Existing schedules targeting the removed endpoint should also be deleted in the hosting dashboard.

A MongoDB lease prevents concurrent sends and Resend's idempotency key protects retries; the original request body is saved so retries match. Resend retains keys for 24 hours. At 23 hours, or for older attempts without a saved request body, the UI blocks retry and asks the admin to check Resend because delivery may already have occurred. A provider acceptance is recorded as Sent, not proof of inbox delivery. No webhook tracks delivery or bounces.

A crash before the notification is attempted requires manual intervention. Monitor the admin orders regularly. Durable automatic recovery and proactive alerting require a queue or scheduled worker; this implementation intentionally uses neither. Review pending and review-required notifications before going live.

Conflicting successes, duplicate captures and chargebacks record a separate `admin_review` email per financial event. Matching later webhooks/manual confirmations do not re-send existing normal emails. Manual retry selects the exact stored event key; recipients and message content cannot be supplied by the browser. Readable references are used in email content while internal random IDs remain the idempotency namespace.
