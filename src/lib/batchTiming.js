// When a batch was made and when it is ready to wear. Shared by the Batches
// list and the exported PNG card so both show the same times.
import { TIERS } from "./tiers";

const DAY_MS = 24 * 60 * 60 * 1000;

// Local YYYY-MM-DD for a Date, to compare against the date-only blend_date.
function localDay(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// Moment maceration started. created_at is the exact save time, but the
// blend date can be back-dated on the bench sheet; when it differs, trust the
// blend date (at the start of that day) since that is when the oil went in.
export function batchStartedAt(batch) {
  const created = batch.created_at ? new Date(batch.created_at) : null;
  if (created && !isNaN(created) && (!batch.blend_date || localDay(created) === batch.blend_date)) {
    return created;
  }
  if (batch.blend_date) {
    const [y, m, d] = batch.blend_date.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return created && !isNaN(created) ? created : null;
}

// Best moment to start using the batch: the end of the family's rest range,
// when the blend has fully rounded out rather than merely become wearable.
export function batchReadyAt(batch) {
  const start = batchStartedAt(batch);
  const rest = TIERS[batch.tier]?.restDays;
  if (!start || !rest) return null;
  // Add calendar days (not a fixed millisecond span) so DST does not shift
  // the ready day by an hour.
  const ready = new Date(start);
  ready.setDate(ready.getDate() + rest[1]);
  return ready;
}

// Date and time in the app's language (Western digits, as everywhere).
export function formatExact(date, locale = "en") {
  if (!date) return "";
  return date.toLocaleString(locale, {
    weekday: "short", year: "numeric", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", numberingSystem: "latn",
  });
}

// A blend date ("2026-09-10", a calendar day with no time zone) as
// "10 Sept 2026" / "10 سبتمبر 2026", Latin digits as elsewhere on the card.
export function formatDay(isoDate, locale = "en") {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate || "");
  if (!m) return isoDate || "";
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(locale, {
    year: "numeric", month: "short", day: "numeric", numberingSystem: "latn",
  });
}

// Time left until `readyAt`, as a message key and count for t():
// { key: "ready" } | { key: "inDays", count } | { key: "inHours", count }.
export function readyCountdown(readyAt, now = new Date()) {
  if (!readyAt) return null;
  const ms = readyAt.getTime() - now.getTime();
  if (ms <= 0) return { key: "ready" };
  const days = Math.ceil(ms / DAY_MS);
  if (days > 1) return { key: "inDays", count: days };
  return { key: "inHours", count: Math.ceil(ms / (60 * 60 * 1000)) };
}
