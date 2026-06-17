import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Open route for local testing — no auth yet.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const {
    serialNumber,
    photoplethysmogram,
    heartRate,
    electrodermalActivity,
    skinTemperature,
    stress,
    fatigue,
    dehydration,
    recordedAt,
  } = (body ?? {}) as Record<string, unknown>;

  if (typeof serialNumber !== "string" || serialNumber.length === 0) {
    return NextResponse.json(
      { error: "serialNumber is required." },
      { status: 400 },
    );
  }

  const device = await prisma.device.findUnique({ where: { serialNumber } });
  if (!device) {
    return NextResponse.json(
      { error: `Device "${serialNumber}" not found.` },
      { status: 404 },
    );
  }

  const reading = await prisma.healthReading.create({
    data: {
      deviceId: device.id,
      photoplethysmogram: toFloatOrNull(photoplethysmogram),
      heartRate: toFloatOrNull(heartRate),
      electrodermalActivity: toFloatOrNull(electrodermalActivity),
      skinTemperature: toFloatOrNull(skinTemperature),
      stress: toFloatOrNull(stress),
      fatigue: toFloatOrNull(fatigue),
      dehydration: toFloatOrNull(dehydration),
      ...(typeof recordedAt === "string"
        ? { recordedAt: new Date(recordedAt) }
        : {}),
    },
  });

  return NextResponse.json(reading, { status: 201 });
}

export async function GET() {
  const readings = await prisma.healthReading.findMany({
    orderBy: { recordedAt: "desc" },
    take: 100,
  });
  return NextResponse.json(readings);
}

function toFloatOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
