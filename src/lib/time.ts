// The server may run in UTC (Vercel and Cloud Run do), so every clock time shown
// to Gemini or in a recommendation must name a time zone explicitly.

/** Used when the forecast does not say which zone the location is in. */
export const DEFAULT_TIME_ZONE = "Asia/Jakarta";

const INDONESIAN_ZONE_LABELS: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Pontianak": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

const ISO_WITH_OFFSET =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

export function isIsoInstant(value: string): boolean {
  return ISO_WITH_OFFSET.test(value);
}

/** "2026-12-24 13:48 WIB". Text that is not a date is returned unchanged. */
export function formatLocalDateTime(iso: string, timeZone = DEFAULT_TIME_ZONE): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  // The Swedish locale writes dates as YYYY-MM-DD HH:mm.
  const local = date.toLocaleString("sv-SE", {
    timeZone,
    dateStyle: "short",
    timeStyle: "short",
  });
  return `${local} ${INDONESIAN_ZONE_LABELS[timeZone] ?? timeZone}`;
}

/** Hour of the day (0-23) in the given zone. */
export function hourInTimeZone(date: Date, timeZone = DEFAULT_TIME_ZONE): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(date),
  );
}

/**
 * "14.00" for a forecast time. BMKG sends local time without an offset
 * ("2026-12-24 14:00:00"), so it is read as written, never converted.
 */
export function formatForecastTime(value: string): string {
  const local = /^\d{4}-\d{2}-\d{2} (\d{2}):(\d{2})/.exec(value);
  if (local) return `${local[1]}.${local[2]}`;

  return new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: DEFAULT_TIME_ZONE,
  });
}
