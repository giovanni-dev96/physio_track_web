"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Employee = { id: string; name: string };

type Device = {
  id: string;
  serialNumber: string;
  model: string;
  isActive: boolean;
  currentEmployee: Employee | null;
};

type PendingTransfer = {
  device: Device;
  toEmployee: Employee;
  fromEmployee: Employee;
};

export default function AssignmentsClient({
  devices,
  employees,
}: {
  devices: Device[];
  employees: Employee[];
}) {
  const router = useRouter();
  // Selected target employee per device row.
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [busyDeviceId, setBusyDeviceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingTransfer, setPendingTransfer] =
    useState<PendingTransfer | null>(null);

  async function assign(
    device: Device,
    employeeId: string,
    confirmTransfer: boolean,
  ) {
    setError(null);
    setBusyDeviceId(device.id);

    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: device.id,
          employeeId,
          confirmTransfer,
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        setPendingTransfer(null);
        setSelections((prev) => {
          const next = { ...prev };
          delete next[device.id];
          return next;
        });
        router.refresh();
        return;
      }

      // Device belongs to someone else — surface the transfer confirmation modal.
      if (res.status === 409 && data?.requiresConfirmation) {
        const toEmployee = employees.find((e) => e.id === employeeId);
        if (toEmployee && data.currentEmployee) {
          setPendingTransfer({
            device,
            toEmployee,
            fromEmployee: data.currentEmployee,
          });
          return;
        }
      }

      setError(data?.error ?? "Failed to assign device.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyDeviceId(null);
    }
  }

  function handleAssignClick(device: Device) {
    const employeeId = selections[device.id];
    if (!employeeId) return;
    assign(device, employeeId, false);
  }

  if (employees.length === 0) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        No employees yet. Seed or create employees before assigning devices.
      </p>
    );
  }

  return (
    <>
      {error && (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      <div className="overflow-x-auto rounded-xl border border-black/[.08] dark:border-white/[.145]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/[.08] bg-zinc-50 text-zinc-600 dark:border-white/[.145] dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Serial</th>
              <th className="px-4 py-3 font-medium">Model</th>
              <th className="px-4 py-3 font-medium">Assigned To</th>
              <th className="px-4 py-3 font-medium">Assign</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((device) => {
              const busy = busyDeviceId === device.id;
              const selected = selections[device.id] ?? "";
              return (
                <tr
                  key={device.id}
                  className="border-b border-black/[.04] last:border-0 dark:border-white/[.08]"
                >
                  <td className="px-4 py-3 font-mono text-zinc-700 dark:text-zinc-300">
                    {device.serialNumber}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                    {device.model}
                  </td>
                  <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                    {device.currentEmployee ? (
                      device.currentEmployee.name
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-500">
                        Unassigned
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={selected}
                        disabled={busy}
                        onChange={(e) =>
                          setSelections((prev) => ({
                            ...prev,
                            [device.id]: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-black/[.08] bg-white px-3 py-2 text-sm text-black outline-none transition-colors focus:border-zinc-500 disabled:opacity-60 dark:border-white/[.145] dark:bg-zinc-900 dark:text-zinc-50"
                      >
                        <option value="">Select employee…</option>
                        {employees.map((employee) => (
                          <option key={employee.id} value={employee.id}>
                            {employee.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busy || !selected}
                        onClick={() => handleAssignClick(device)}
                        className="flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#ccc]"
                      >
                        {busy ? "Assigning…" : "Assign"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pendingTransfer && (
        <TransferModal
          transfer={pendingTransfer}
          busy={busyDeviceId === pendingTransfer.device.id}
          onCancel={() => setPendingTransfer(null)}
          onConfirm={() =>
            assign(
              pendingTransfer.device,
              pendingTransfer.toEmployee.id,
              true,
            )
          }
        />
      )}
    </>
  );
}

function TransferModal({
  transfer,
  busy,
  onCancel,
  onConfirm,
}: {
  transfer: PendingTransfer;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { device, fromEmployee, toEmployee } = transfer;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-black/[.08] bg-white p-6 shadow-lg dark:border-white/[.145] dark:bg-zinc-950">
        <h2 className="mb-2 text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
          Transfer device?
        </h2>
        <p className="mb-6 text-sm text-zinc-600 dark:text-zinc-400">
          Device{" "}
          <span className="font-mono font-medium text-black dark:text-zinc-50">
            {device.serialNumber}
          </span>{" "}
          is currently assigned to{" "}
          <span className="font-medium text-black dark:text-zinc-50">
            {fromEmployee.name}
          </span>
          . Assigning it to{" "}
          <span className="font-medium text-black dark:text-zinc-50">
            {toEmployee.name}
          </span>{" "}
          will end the current assignment. Are you sure?
        </p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="flex h-10 items-center justify-center rounded-lg border border-black/[.08] px-4 text-sm font-medium transition-colors hover:bg-black/[.04] disabled:opacity-60 dark:border-white/[.145] dark:hover:bg-white/[.06]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#ccc]"
          >
            {busy ? "Transferring…" : "Confirm transfer"}
          </button>
        </div>
      </div>
    </div>
  );
}
