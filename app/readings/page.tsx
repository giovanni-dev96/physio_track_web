import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import ReadingsClient from "./ReadingsClient";

export const dynamic = "force-dynamic";

export default async function ReadingsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const employees = await prisma.employee.findMany({
    where: { managerId: session.user.id },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex-1 p-6">
        <h1 className="mb-4 text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Health Readings
        </h1>
        <ReadingsClient employees={employees} />
      </main>
    </div>
  );
}
