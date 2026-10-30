export const DELIVERY_TIME_ZONE = "Asia/Colombo";

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function localDateKey(value = new Date(), timeZone = DELIVERY_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type) => parts.find((row) => row.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function utcDate(dateKey) {
  if (!DATE_PATTERN.test(dateKey || "")) throw new Error("Invalid date.");
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.toISOString().slice(0, 10) !== dateKey) throw new Error("Invalid date.");
  return date;
}

export function addCalendarDays(dateKey, days) {
  return new Date(utcDate(dateKey).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function isWorkingDay(dateKey, excludedDates = []) {
  const day = utcDate(dateKey).getUTCDay();
  return day !== 0 && day !== 6 && !new Set(excludedDates).has(dateKey);
}

export function addWorkingDays(dateKey, workingDays, excludedDates = []) {
  if (!Number.isInteger(workingDays) || workingDays < 1) throw new Error("Working days must be a positive integer.");
  let cursor = dateKey;
  let counted = 0;
  while (counted < workingDays) {
    cursor = addCalendarDays(cursor, 1);
    if (isWorkingDay(cursor, excludedDates)) counted += 1;
  }
  return cursor;
}

export function effectiveDeliveryRange(settings, dateKey) {
  const override = settings?.temporaryOverride;
  const overrideActive = Boolean(
    override?.enabled && override.startsOn && override.endsOn &&
    dateKey >= override.startsOn && dateKey <= override.endsOn
  );
  return overrideActive
    ? { minWorkingDays: override.minWorkingDays, maxWorkingDays: override.maxWorkingDays, source: "temporary" }
    : { minWorkingDays: settings.normalMinWorkingDays, maxWorkingDays: settings.normalMaxWorkingDays, source: "normal" };
}

export function calculateDeliveryEstimate(settings, placedAt = new Date()) {
  const placedOn = localDateKey(placedAt);
  const range = effectiveDeliveryRange(settings, placedOn);
  const excludedDates = (settings.nonWorkingDays || []).filter((row) => row.excluded !== false).map((row) => row.date);
  // Admin pre-orders take priority until their delivery start date.
  const deliveriesFrom = settings.preorder?.deliveriesFrom;
  if (settings.preorder?.enabled && deliveriesFrom && placedOn < deliveriesFrom) return {
    ...range, placedOn, earliestDate: deliveriesFrom, latestDate: deliveriesFrom,
    preorder: true, deliveriesFrom, preorderMessage: settings.preorder.message || "", calculatedAt: new Date(),
  };
  return {
    ...range,
    placedOn,
    earliestDate: addWorkingDays(placedOn, range.minWorkingDays, excludedDates),
    latestDate: addWorkingDays(placedOn, range.maxWorkingDays, excludedDates),
    calculatedAt: new Date(),
  };
}

export function formatDeliveryDate(dateKey, locale = "en-GB") {
  if (!dateKey) return "";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(utcDate(dateKey));
}

export function formatDeliveryWindow(estimate, locale = "en-GB") {
  if (estimate?.preorder && estimate.deliveriesFrom) return [`Pre-order: deliveries from ${formatDeliveryDate(estimate.deliveriesFrom, locale)} onwards`, estimate.preorderMessage].filter(Boolean).join(". ");
  if (!estimate?.earliestDate || !estimate?.latestDate) return "";
  return `${formatDeliveryDate(estimate.earliestDate, locale)} – ${formatDeliveryDate(estimate.latestDate, locale)}`;
}
