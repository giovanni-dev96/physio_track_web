import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  serialNumber: z.string().trim().min(1),
  model: z.string().trim().min(1),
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "serialNumber and model are required." },
      { status: 400 },
    );
  }

  const { serialNumber, model } = parsed.data;

  try {
    // The device starts active (default) and unassigned — no DeviceAssignment
    // row. Managers assign it later via the assignments panel.
    const device = await prisma.device.create({
      data: { serialNumber, model },
    });

    return NextResponse.json(device, { status: 201 });
  } catch (error) {
    // serialNumber is @unique — a duplicate trips the unique constraint.
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "A device with this serial number already exists." },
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
