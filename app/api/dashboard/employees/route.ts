import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Live monitoring snapshot for the Dashboard page: every employee of the
// signed-in manager, their currently-assigned device (if any), and that
// device's most recent stress/fatigue/dehydration reading.
//
// The client polls this every 5 minutes.

export const dynamic = "force-dynamic";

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

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const employees = await prisma.employee.findMany({
    where: { managerId: session.user.id },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      // The single open assignment (enforced unique per device by a partial index).
      deviceAssignments: {
        where: { unassignedAt: null },
        select: { device: { select: { id: true, serialNumber: true } } },
        take: 1,
      },
    },
  });

  const snapshots: EmployeeSnapshot[] = await Promise.all(
    employees.map(async (employee) => {
      const device = employee.deviceAssignments[0]?.device ?? null;

      // Latest reading on the currently-assigned device.
      const latest = device
        ? await prisma.healthReading.findFirst({
            where: { deviceId: device.id },
            orderBy: { recordedAt: "desc" },
            select: {
              stress: true,
              fatigue: true,
              dehydration: true,
              recordedAt: true,
            },
          })
        : null;

      return {
        employeeId: employee.id,
        name: employee.name,
        deviceSerial: device?.serialNumber ?? null,
        hasDevice: device !== null,
        stress: latest?.stress ?? null,
        fatigue: latest?.fatigue ?? null,
        dehydration: latest?.dehydration ?? null,
        recordedAt: latest?.recordedAt.toISOString() ?? null,
      };
    }),
  );

  return NextResponse.json(snapshots);
}
