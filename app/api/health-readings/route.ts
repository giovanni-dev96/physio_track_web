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
    deviceId,
    photoplethysmogram,
    heartRate,
    electrodermalActivity,
    skinTemperature,
    recordedAt,
  } = (body ?? {}) as Record<string, unknown>;

  if (typeof deviceId !== "string" || deviceId.length === 0) {
    return NextResponse.json(
      { error: "deviceId is required." },
      { status: 400 },
    );
  }

  const device = await prisma.device.findUnique({ where: { id: deviceId } });
  if (!device) {
    return NextResponse.json(
      { error: `Device "${deviceId}" not found.` },
      { status: 404 },
    );
  }

  const reading = await prisma.healthReading.create({
    data: {
      deviceId,
      photoplethysmogram: toFloatOrNull(photoplethysmogram),
      heartRate: toFloatOrNull(heartRate),
      electrodermalActivity: toFloatOrNull(electrodermalActivity),
      skinTemperature: toFloatOrNull(skinTemperature),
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
