"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewDeviceForm() {
  const router = useRouter();
  const [serialNumber, setSerialNumber] = useState("");
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const serial = serialNumber.trim();
    const deviceModel = model.trim();
    if (!serial || !deviceModel) return;

    setError(null);
    setBusy(true);

    try {
      const res = await fetch("/api/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serialNumber: serial, model: deviceModel }),
      });

      if (res.ok) {
        setSerialNumber("");
        setModel("");
        router.refresh();
        return;
      }

      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Failed to create device.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6">
      <form onSubmit={handleSubmit} className="flex items-end gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Serial number
          </span>
          <input
            type="text"
            value={serialNumber}
            disabled={busy}
            onChange={(e) => setSerialNumber(e.target.value)}
            placeholder="DEV-0006"
            className="w-48 rounded-lg border border-black/[.08] bg-transparent px-3 py-2 font-mono text-sm text-black outline-none transition-colors focus:border-zinc-500 disabled:opacity-60 dark:border-white/[.145] dark:text-zinc-50"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Model
          </span>
          <input
            type="text"
            value={model}
            disabled={busy}
            onChange={(e) => setModel(e.target.value)}
            placeholder="PhysioBand X1"
            className="w-48 rounded-lg border border-black/[.08] bg-transparent px-3 py-2 text-sm text-black outline-none transition-colors focus:border-zinc-500 disabled:opacity-60 dark:border-white/[.145] dark:text-zinc-50"
          />
        </label>
        <button
          type="submit"
          disabled={busy || !serialNumber.trim() || !model.trim()}
          className="flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#ccc]"
        >
          {busy ? "Adding…" : "New Device"}
        </button>
      </form>

      {error && (
        <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
