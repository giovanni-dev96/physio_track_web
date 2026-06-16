import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const assignSchema = z.object({
  deviceId: z.string().min(1),
  employeeId: z.string().min(1),
  // Caller must opt in to move a device away from another employee. The UI
  // sets this only after the manager confirms the transfer in the modal.
  confirmTransfer: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = assignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "deviceId and employeeId are required." },
      { status: 400 },
    );
  }

  const { deviceId, employeeId, confirmTransfer } = parsed.data;

  const device = await prisma.device.findUnique({ where: { id: deviceId } });
  if (!device) {
    return NextResponse.json({ error: "Device not found." }, { status: 404 });
  }

  // Only employees managed by the signed-in manager can be assigned to.
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
  });
  if (!employee || employee.managerId !== session.user.id) {
    return NextResponse.json({ error: "Employee not found." }, { status: 404 });
  }

  // The active assignment, if any, is the one that was never unassigned.
  const activeAssignment = await prisma.deviceAssignment.findFirst({
    where: { deviceId, unassignedAt: null },
    include: { employee: true },
  });

  try {
    if (activeAssignment) {
      if (activeAssignment.employeeId === employeeId) {
        return NextResponse.json(
          { error: "Device is already assigned to this employee." },
          { status: 409 },
        );
      }

      // Assigned to someone else: require explicit confirmation before transfer.
      if (!confirmTransfer) {
        return NextResponse.json(
          {
            error: "Device is currently assigned to another employee.",
            requiresConfirmation: true,
            currentEmployee: {
              id: activeAssignment.employee.id,
              name: activeAssignment.employee.name,
            },
          },
          { status: 409 },
        );
      }

      // Transfer: close the previous assignment and open a new one atomically.
      // The update runs before the create so the device leaves the partial
      // unique index (one active assignment per device) before the new row enters.
      const [, assignment] = await prisma.$transaction([
        prisma.deviceAssignment.update({
          where: { id: activeAssignment.id },
          data: { unassignedAt: new Date() },
        }),
        prisma.deviceAssignment.create({ data: { deviceId, employeeId } }),
      ]);

      return NextResponse.json(assignment, { status: 201 });
    }

    const assignment = await prisma.deviceAssignment.create({
      data: { deviceId, employeeId },
    });

    return NextResponse.json(assignment, { status: 201 });
  } catch (error) {
    // Lost a race against a concurrent assignment to the same device — the
    // partial unique index rejected the duplicate active row.
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "Device was just assigned by someone else. Please refresh." },
        { status: 409 },
      );
    }
    throw error;
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}
