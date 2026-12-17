# Maintenance mode

The site maintenance switch is controlled from Admin → Settings. Public page and API requests are redirected or rejected while authenticated admin routes remain available.

The proxy skips non-API static assets and keeps the maintenance state in a short-lived in-memory cache. The cache lasts 30 seconds per Vercel instance, so enabling or disabling maintenance can take up to 30 seconds to reach every warm instance. Redis remains the source of truth.

## Future payment handling

PayHere is currently disabled, so no payment-route changes are included. If PayHere is enabled later, review the proxy maintenance rules before launch. In particular, signed payment notification webhooks may need to remain reachable during maintenance so completed payments can still be recorded. Any exemption must preserve the route's existing signature verification and should be tested separately.

No Cron job, scheduled task, background worker, or automatic retry process is required for maintenance mode.
