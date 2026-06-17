import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Open route for local testing — no auth yet.
// Accepts a batch of readings from a single device to avoid one request per reading.
const MAX_BATCH_SIZE = 1000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { serialNumber, readings } = (body ?? {}) as Record<string, unknown>;

  if (typeof serialNumber !== "string" || serialNumber.length === 0) {
    return NextResponse.json(
      { error: "serialNumber is required." },
      { status: 400 },
    );
  }

  if (!Array.isArray(readings)) {
    return NextResponse.json(
      { error: "readings must be an array." },
      { status: 400 },
    );
  }

  if (readings.length === 0) {
    return NextResponse.json(
      { error: "readings must not be empty." },
      { status: 400 },
    );
  }

  if (readings.length > MAX_BATCH_SIZE) {
    return NextResponse.json(
      { error: `readings must not exceed ${MAX_BATCH_SIZE} per batch.` },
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

  const data = (readings as unknown[]).map((reading) => {
    const {
      photoplethysmogram,
      heartRate,
      electrodermalActivity,
      skinTemperature,
      stress,
      fatigue,
      dehydration,
      recordedAt,
    } = (reading ?? {}) as Record<string, unknown>;

    return {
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
    };
  });

  const result = await prisma.healthReading.createMany({ data });

  return NextResponse.json({ count: result.count }, { status: 201 });
}

function toFloatOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
