import { METRICS, metricChipClasses } from "@/lib/metrics";

// A live monitoring card for one employee on the Dashboard.
// - Top-left dot: grey when no device is assigned, green when one is.
// - Three metric chips colour-coded green→orange→red by their last value.
// - Device serial is dimmed; "—" shown when a metric has no reading.

export type EmployeeSnapshot = {
  employeeId: string;
  name: string;
  deviceSerial: string | null;
  hasDevice: boolean;
  stress: number | null;
  fatigue: number | null;
  dehydration: number | null;
  recordedAt: string | null;
};

export default function EmployeeCard({ snapshot }: { snapshot: EmployeeSnapshot }) {
  const values: Record<string, number | null> = {
    stress: snapshot.stress,
    fatigue: snapshot.fatigue,
    dehydration: snapshot.dehydration,
  };

  return (
    <div className="relative rounded-xl border border-black/[.08] p-5 dark:border-white/[.145]">
      {/* Monitoring dot */}
      <span
        className={`absolute left-3 top-3 h-2.5 w-2.5 rounded-full ${
          snapshot.hasDevice
            ? "bg-green-500"
            : "bg-zinc-300 dark:bg-zinc-600"
        }`}
        title={snapshot.hasDevice ? "Device assigned" : "No device assigned"}
      />

      <div className="mb-4 pl-4">
        <h3 className="text-base font-semibold tracking-tight text-black dark:text-zinc-50">
          {snapshot.name}
        </h3>
        <p className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
          {snapshot.deviceSerial ?? "No device"}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {METRICS.map((m) => {
          const value = values[m.key];
          return (
            <div
              key={m.key}
              className={`flex flex-col items-center rounded-lg py-2 ${metricChipClasses(value)}`}
            >
              <span className="text-lg font-semibold leading-none">
                {value === null ? "—" : Math.round(value)}
              </span>
              <span className="mt-1 text-[11px] font-medium opacity-80">
                {m.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
