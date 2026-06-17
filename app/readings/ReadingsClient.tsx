"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { METRICS, type MetricKey } from "@/lib/metrics";
import {
  RANGES,
  type RangeKey,
  timeWindow,
  todayISODate,
} from "@/lib/timeWindow";
import HighlightCard from "@/components/HighlightCard";

type Employee = { id: string; name: string };

type SeriesPoint = {
  t: string;
  stress: number | null;
  fatigue: number | null;
  dehydration: number | null;
};

type Extreme = { value: number; recordedAt: string } | null;
type Highlights = Record<MetricKey, { max: Extreme; min: Extreme }>;

type SeriesResponse = { series: SeriesPoint[]; highlights: Highlights };

// Theme-aware tooltip — Recharts' default has a hardcoded white background,
// which is unreadable in dark mode. This uses the app's Tailwind dark classes.
type TooltipEntry = {
  name?: string;
  value?: number | string | null;
  color?: string;
  dataKey?: string | number;
};

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-black/[.08] bg-white px-3 py-2 text-xs shadow-sm dark:border-white/[.145] dark:bg-zinc-900">
      <p className="mb-1.5 font-medium text-zinc-600 dark:text-zinc-300">
        {label ? new Date(label).toLocaleString() : ""}
      </p>
      <div className="flex flex-col gap-1">
        {payload.map((entry) => (
          <div key={String(entry.dataKey)} className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-zinc-500 dark:text-zinc-400">{entry.name}</span>
            <span className="ml-auto font-medium text-black dark:text-zinc-50">
              {entry.value === null || entry.value === undefined
                ? "—"
                : Math.round(Number(entry.value))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReadingsClient({ employees }: { employees: Employee[] }) {
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? "");
  const [date, setDate] = useState(todayISODate());
  const [range, setRange] = useState<RangeKey>("day");
  const [enabled, setEnabled] = useState<Record<MetricKey, boolean>>({
    stress: true,
    fatigue: true,
    dehydration: true,
  });

  const [data, setData] = useState<SeriesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!employeeId) {
      setData(null);
      return;
    }
    const { start, end } = timeWindow(date, range);
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        employeeId,
        start: start.toISOString(),
        end: end.toISOString(),
      });
      const res = await fetch(`/api/readings/series?${params}`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Failed to load readings.");
        setData(null);
        return;
      }
      setData((await res.json()) as SeriesResponse);
    } catch {
      setError("Network error. Please try again.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [employeeId, date, range]);

  useEffect(() => {
    // Fetch on mount and whenever the filters change — a genuine sync with an
    // external system, so the cascading-render guard doesn't apply here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  // Don't let the user turn off every series — keep at least one visible.
  function toggle(key: MetricKey) {
    setEnabled((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  }

  const tickFormatter = useCallback(
    (iso: string) => {
      const d = new Date(iso);
      if (range === "day") {
        return `${String(d.getHours()).padStart(2, "0")}:${String(
          d.getMinutes(),
        ).padStart(2, "0")}`;
      }
      return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(
        d.getDate(),
      ).padStart(2, "0")}`;
    },
    [range],
  );

  const hasData = (data?.series.length ?? 0) > 0;
  const activeMetrics = useMemo(
    () => METRICS.filter((m) => enabled[m.key]),
    [enabled],
  );

  if (employees.length === 0) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        No employees yet. Add one on the Employees tab to see their readings.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Employee
          </span>
          <select
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="h-10 w-56 rounded-lg border border-black/[.08] bg-white px-3 text-sm text-black outline-none transition-colors focus:border-zinc-500 disabled:opacity-60 dark:border-white/[.145] dark:bg-zinc-900 dark:text-zinc-50"
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Date
          </span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-10 rounded-lg border border-black/[.08] bg-transparent px-3 text-sm text-black outline-none transition-colors focus:border-zinc-500 dark:border-white/[.145] dark:text-zinc-50"
          />
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Range
          </span>
          <div className="flex h-10 items-center rounded-lg border border-black/[.08] p-1 dark:border-white/[.145]">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`h-full rounded-md px-3 text-sm font-medium transition-colors ${
                  range === r.key
                    ? "bg-black/[.06] text-black dark:bg-white/[.1] dark:text-zinc-50"
                    : "text-zinc-600 hover:bg-black/[.04] dark:text-zinc-400 dark:hover:bg-white/[.06]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Metric toggles */}
      <div className="flex flex-wrap gap-2">
        {METRICS.map((m) => {
          const on = enabled[m.key];
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => toggle(m.key)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                on
                  ? "border-transparent text-white"
                  : "border-black/[.08] text-zinc-500 dark:border-white/[.145] dark:text-zinc-400"
              }`}
              style={on ? { backgroundColor: m.color } : undefined}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: on ? "#fff" : m.color }}
              />
              {m.label}
            </button>
          );
        })}
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {/* Chart */}
      <div className="rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]">
        {loading && !data ? (
          <p className="py-24 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Loading…
          </p>
        ) : !hasData ? (
          <p className="py-24 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No readings in this window.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={340}>
            <LineChart data={data!.series} margin={{ top: 8, right: 16, bottom: 8, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-black/[.08] dark:text-white/[.1]" />
              <XAxis
                dataKey="t"
                tickFormatter={tickFormatter}
                tick={{ fontSize: 12 }}
                stroke="currentColor"
                className="text-zinc-500"
                minTickGap={32}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 12 }}
                stroke="currentColor"
                className="text-zinc-500"
                width={40}
              />
              <Tooltip content={<ChartTooltip />} />
              {activeMetrics.map((m) => (
                <Line
                  key={m.key}
                  type="monotone"
                  dataKey={m.key}
                  name={m.label}
                  stroke={m.color}
                  dot={false}
                  strokeWidth={2}
                  connectNulls
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Highlight cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {METRICS.map((m) => (
          <div key={m.key} className="flex flex-col gap-4">
            <HighlightCard
              label={m.label}
              kind="max"
              value={data?.highlights[m.key]?.max?.value ?? null}
              recordedAt={data?.highlights[m.key]?.max?.recordedAt ?? null}
            />
            <HighlightCard
              label={m.label}
              kind="min"
              value={data?.highlights[m.key]?.min?.value ?? null}
              recordedAt={data?.highlights[m.key]?.min?.recordedAt ?? null}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
