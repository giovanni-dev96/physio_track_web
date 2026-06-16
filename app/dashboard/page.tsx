import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";

export const dynamic = "force-dynamic";

function formatValue(value: number | null) {
  return value === null ? "—" : value.toString();
}

type Assignment = {
  assignedAt: Date;
  unassignedAt: Date | null;
  employee: { name: string };
};

function employeeAtTime(assignments: Assignment[], recordedAt: Date): string {
  // Walk assignments in chronological order; find the one that was open
  // when the reading was recorded (assignedAt <= recordedAt, and either
  // still open or closed after the reading).
  const match = assignments
    .filter((a) => a.assignedAt <= recordedAt)
    .findLast((a) => a.unassignedAt === null || a.unassignedAt > recordedAt);
  return match?.employee.name ?? "—";
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const readings = await prisma.healthReading.findMany({
    orderBy: { recordedAt: "desc" },
    take: 100,
    include: {
      device: {
        select: {
          serialNumber: true,
          assignments: {
            orderBy: { assignedAt: "asc" },
            include: { employee: { select: { name: true } } },
          },
        },
      },
    },
  });

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex-1 p-6">
        <h1 className="mb-4 text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Health Readings
        </h1>

        {readings.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No readings yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-black/[.08] dark:border-white/[.145]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/[.08] bg-zinc-50 text-zinc-600 dark:border-white/[.145] dark:bg-zinc-900 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Recorded At</th>
                  <th className="px-4 py-3 font-medium">Device</th>
                  <th className="px-4 py-3 font-medium">Employee</th>
                  <th className="px-4 py-3 font-medium">PPG</th>
                  <th className="px-4 py-3 font-medium">Heart Rate</th>
                  <th className="px-4 py-3 font-medium">EDA</th>
                  <th className="px-4 py-3 font-medium">Skin Temp</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((reading) => (
                  <tr
                    key={reading.id}
                    className="border-b border-black/[.04] last:border-0 dark:border-white/[.08]"
                  >
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {reading.recordedAt.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-700 dark:text-zinc-300">
                      {reading.device.serialNumber}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {employeeAtTime(reading.device.assignments, reading.recordedAt)}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {formatValue(reading.photoplethysmogram)}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {formatValue(reading.heartRate)}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {formatValue(reading.electrodermalActivity)}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {formatValue(reading.skinTemperature)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
