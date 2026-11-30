import { parseTeeTimeLabel } from "./golfCall.ts";

// Display-only: don't change stored labels or infer an ambiguous afternoon
// time. Bare 11 is the reported legacy case, confirmed as 11 in the morning.
export function formatRoundTimeLabel(label: string, locale: string): string {
  const trimmed = label.trim();
  const explicit = /^(?:\d{1,2}:\d{2}|\d{1,2}(?::\d{2})?\s*[ap]\.?\s*m\.?)$/i.test(trimmed);
  const bare = /^\d{1,2}$/.test(trimmed) ? Number(trimmed) : NaN;
  const time = explicit ? parseTeeTimeLabel(trimmed) :
    (bare === 0 || bare === 11 || (bare >= 13 && bare <= 23)) ? { hours: bare, minutes: 0 } : null;
  if (!time) return label;
  const value = new Date(Date.UTC(2000, 0, 1, time.hours, time.minutes));
  return new Intl.DateTimeFormat(locale, {hour: "numeric", minute: "2-digit", timeZone: "UTC"}).format(value).replace(/[\u00a0\u202f]/g, " ");
}
