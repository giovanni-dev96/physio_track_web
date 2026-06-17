// Computes the [start, end) time window for the Readings page filters.
// The window is derived on the client and sent to the API as explicit ISO
// timestamps, so the server makes no assumptions about the manager's timezone.

export type RangeKey = "day" | "week" | "month";

export const RANGES: { key: RangeKey; label: string }[] = [
  { key: "day", label: "This Day" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
];

// Target number of points for the down-sampled line chart. The server averages
// readings into at most this many time buckets so week/month windows stay light.
export const BUCKET_COUNT = 200;

export type TimeWindow = { start: Date; end: Date };

// `date` is a YYYY-MM-DD string from <input type="date">, interpreted in local time.
export function timeWindow(date: string, range: RangeKey): TimeWindow {
  const [y, m, d] = date.split("-").map(Number);
  const day = new Date(y, m - 1, d); // local midnight of the chosen day

  if (range === "day") {
    const start = day;
    const end = new Date(y, m - 1, d + 1);
    return { start, end };
  }

  if (range === "week") {
    // Week containing the chosen day, starting on Sunday.
    const start = new Date(y, m - 1, d - day.getDay());
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    return { start, end };
  }

  // month
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 1);
  return { start, end };
}

// Today's date as a YYYY-MM-DD string in local time (default for the picker).
export function todayISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
