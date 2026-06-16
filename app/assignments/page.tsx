import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AssignmentsClient from "./AssignmentsClient";
import NewDeviceForm from "./NewDeviceForm";

export const dynamic = "force-dynamic";

export default async function AssignmentsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const [devices, employees] = await Promise.all([
    prisma.device.findMany({
      orderBy: { serialNumber: "asc" },
      include: {
        // The active assignment is the one that was never unassigned.
        assignments: {
          where: { unassignedAt: null },
          include: { employee: true },
          take: 1,
        },
      },
    }),
    prisma.employee.findMany({
      where: { managerId: session.user.id },
      orderBy: { name: "asc" },
    }),
  ]);

  const deviceData = devices.map((device) => {
    const active = device.assignments[0];
    return {
      id: device.id,
      serialNumber: device.serialNumber,
      model: device.model,
      isActive: device.isActive,
      currentEmployee: active
        ? { id: active.employee.id, name: active.employee.name }
        : null,
    };
  });

  const employeeData = employees.map((employee) => ({
    id: employee.id,
    name: employee.name,
  }));

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex-1 p-6">
        <h1 className="mb-4 text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Device Assignments
        </h1>
        <NewDeviceForm />
        <AssignmentsClient devices={deviceData} employees={employeeData} />
      </main>
    </div>
  );
}
