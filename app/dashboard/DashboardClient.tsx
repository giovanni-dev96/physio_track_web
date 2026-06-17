"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import EmployeeCard, { type EmployeeSnapshot } from "@/components/EmployeeCard";

const REFRESH_MS = 5 * 60 * 1000; // poll every 5 minutes

export default function DashboardClient() {
  const [snapshots, setSnapshots] = useState<EmployeeSnapshot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  // Avoid overlapping fetches if a refresh is already in flight.
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await fetch("/api/dashboard/employees", { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Failed to load dashboard.");
        return;
      }
      setSnapshots((await res.json()) as EmployeeSnapshot[]);
      setUpdatedAt(new Date());
      setError(null);
    } catch {
      setError("Network error. Retrying on the next refresh.");
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    // Initial fetch plus polling — a genuine sync with an external system, so
    // the cascading-render guard doesn't apply here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();

    // setInterval is the reliable baseline; also refresh when the tab regains
    // focus so a backgrounded dashboard catches up immediately.
    const interval = setInterval(load, REFRESH_MS);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  if (snapshots === null && !error) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading…</p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
        {updatedAt && <span>Updated {updatedAt.toLocaleTimeString()}</span>}
        {error && <span className="text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {snapshots && snapshots.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No employees yet. Add one on the Employees tab.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {snapshots?.map((snapshot) => (
            <EmployeeCard key={snapshot.employeeId} snapshot={snapshot} />
          ))}
        </div>
      )}
    </div>
  );
}
