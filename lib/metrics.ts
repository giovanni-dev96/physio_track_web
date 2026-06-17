// The three health metrics surfaced in the UI. The other reading fields
// (PPG, heart rate, EDA, skin temperature) are stored but never displayed.
// All three are on a 0–100 scale.

export type MetricKey = "stress" | "fatigue" | "dehydration";

export type MetricConfig = {
  key: MetricKey;
  label: string;
  // Line colour used by Recharts on the Readings page.
  color: string;
};

export const METRICS: MetricConfig[] = [
  { key: "stress", label: "Stress", color: "#ef4444" },
  { key: "fatigue", label: "Fatigue", color: "#3b82f6" },
  { key: "dehydration", label: "Dehydration", color: "#f59e0b" },
];

// Color code for a 0–100 metric value: green near 0, orange in the middle,
// red near 100. Returns Tailwind classes for a chip (background + text).
// Shared by the Dashboard EmployeeCards so the scale is defined in one place.
export function metricChipClasses(value: number | null): string {
  if (value === null) {
    return "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500";
  }
  if (value < 34) {
    return "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400";
  }
  if (value < 67) {
    return "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400";
  }
  return "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400";
}
