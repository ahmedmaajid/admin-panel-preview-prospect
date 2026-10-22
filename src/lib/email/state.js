// Resend remembers idempotency keys for 24 hours. Leave a margin for clock skew.
export function emailDisplayState(event, now = Date.now()) {
  if (event.state === "sent") return "sent";
  if (event.state === "review" || (event.firstAttemptAt && now - new Date(event.firstAttemptAt).getTime() >= 23 * 60 * 60 * 1000)) return "review";
  if (event.state === "sending") return new Date(event.leaseUntil).getTime() > now ? "sending" : "pending";
  return event.state === "failed" ? "failed" : "pending";
}
