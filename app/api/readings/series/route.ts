import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/prisma/generated/client";
import { METRICS, type MetricKey } from "@/lib/metrics";
import { BUCKET_COUNT } from "@/lib/timeWindow";

// Time-series + highlight stats for one employee's stress/fatigue/dehydration
// readings within a [start, end) window. Week/month windows are down-sampled
// into BUCKET_COUNT time buckets (averaged) so the client never receives the
// full firehose of readings.

type SeriesPoint = {
  t: string; // ISO timestamp of the bucket start
  stress: number | null;
  fatigue: number | null;
  dehydration: number | null;
};

type Extreme = { value: number; recordedAt: string } | null;
type Highlight = { max: Extreme; min: Extreme };

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get("employeeId");
  const startParam = searchParams.get("start");
  const endParam = searchParams.get("end");

  if (!employeeId || !startParam || !endParam) {
    return NextResponse.json(
      { error: "employeeId, start and end are required." },
      { status: 400 },
    );
  }

  const start = new Date(startParam);
  const end = new Date(endParam);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return NextResponse.json(
      { error: "Invalid start/end window." },
      { status: 400 },
    );
  }

  // The employee must belong to the signed-in manager.
  const employee = await prisma.employee.findFirst({
    where: { id: employeeId, managerId: session.user.id },
    select: { id: true },
  });
  if (!employee) {
    return NextResponse.json({ error: "Employee not found." }, { status: 404 });
  }

  const bucketSeconds = Math.max(
    1,
    Math.floor((end.getTime() - start.getTime()) / 1000 / BUCKET_COUNT),
  );

  // Readings count only while the employee actually wore the device, so join
  // each reading to an open assignment window for this employee.
  const wornBy = Prisma.sql`
    "HealthReading" hr
    JOIN "DeviceAssignment" da
      ON da."deviceId" = hr."deviceId"
     AND hr."recordedAt" >= da."assignedAt"
     AND (da."unassignedAt" IS NULL OR hr."recordedAt" < da."unassignedAt")
    WHERE da."employeeId" = ${employeeId}
      AND hr."recordedAt" >= ${start}
      AND hr."recordedAt" < ${end}
  `;

  const rows = await prisma.$queryRaw<
    { t: Date; stress: number | null; fatigue: number | null; dehydration: number | null }[]
  >(Prisma.sql`
    SELECT
      to_timestamp(floor(extract(epoch from hr."recordedAt") / ${bucketSeconds}) * ${bucketSeconds}) AS t,
      avg(hr."stress")      AS stress,
      avg(hr."fatigue")     AS fatigue,
      avg(hr."dehydration") AS dehydration
    FROM ${wornBy}
    GROUP BY 1
    ORDER BY 1
  `);

  const series: SeriesPoint[] = rows.map((r) => ({
    t: r.t.toISOString(),
    stress: numOrNull(r.stress),
    fatigue: numOrNull(r.fatigue),
    dehydration: numOrNull(r.dehydration),
  }));

  // Highlights use the actual extreme readings (not bucket averages).
  const highlights = {} as Record<MetricKey, Highlight>;
  for (const { key } of METRICS) {
    const col = Prisma.raw(`"${key}"`);
    const [max, min] = await Promise.all([
      extreme(wornBy, col, "DESC"),
      extreme(wornBy, col, "ASC"),
    ]);
    highlights[key] = { max, min };
  }

  return NextResponse.json({ series, highlights, bucketSeconds });
}

async function extreme(
  wornBy: Prisma.Sql,
  col: Prisma.Sql,
  dir: "ASC" | "DESC",
): Promise<Extreme> {
  const order = Prisma.raw(dir);
  const rows = await prisma.$queryRaw<{ value: number; recordedAt: Date }[]>(Prisma.sql`
    SELECT hr.${col} AS value, hr."recordedAt" AS "recordedAt"
    FROM ${wornBy}
      AND hr.${col} IS NOT NULL
    ORDER BY hr.${col} ${order}
    LIMIT 1
  `);
  const row = rows[0];
  if (!row) return null;
  return { value: Number(row.value), recordedAt: row.recordedAt.toISOString() };
}

function numOrNull(value: number | null): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
