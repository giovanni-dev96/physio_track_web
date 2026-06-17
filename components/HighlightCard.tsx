// A single max/min highlight for one metric on the Readings page.
// Max uses a red ▼ (peak), min uses a green ▲ (trough). Value is rounded to an
// integer; date and time are shown on separate lines (MM/dd/yyyy and hh:mm).

type Props = {
  label: string;
  kind: "max" | "min";
  value: number | null;
  recordedAt: string | null;
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}/${d.getFullYear()}`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${min}`;
}

export default function HighlightCard({ label, kind, value, recordedAt }: Props) {
  const isMax = kind === "max";
  const triangle = isMax ? "▼" : "▲";
  const triangleColor = isMax
    ? "text-red-500 dark:text-red-400"
    : "text-green-500 dark:text-green-400";

  return (
    <div className="rounded-xl border border-black/[.08] p-4 dark:border-white/[.145]">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
          {label} {isMax ? "Max" : "Min"}
        </span>
        <span className={`text-lg leading-none ${triangleColor}`}>{triangle}</span>
      </div>

      {value === null || recordedAt === null ? (
        <p className="mt-3 text-2xl font-semibold text-zinc-400 dark:text-zinc-500">
          —
        </p>
      ) : (
        <>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
            {Math.round(value)}
          </p>
          <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            <p>{formatDate(recordedAt)}</p>
            <p>{formatTime(recordedAt)}</p>
          </div>
        </>
      )}
    </div>
  );
}
