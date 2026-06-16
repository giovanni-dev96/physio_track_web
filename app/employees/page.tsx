import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import EmployeesClient from "./EmployeesClient";

export const dynamic = "force-dynamic";

export default async function EmployeesPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  const employees = await prisma.employee.findMany({
    where: { managerId: session.user.id },
    orderBy: { name: "asc" },
  });

  const employeeData = employees.map((employee) => ({
    id: employee.id,
    name: employee.name,
    createdAt: employee.createdAt.toISOString(),
  }));

  return (
    <div className="flex flex-1 flex-col">
      <Navbar />
      <main className="flex-1 p-6">
        <h1 className="mb-4 text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Employees
        </h1>
        <EmployeesClient employees={employeeData} />
      </main>
    </div>
  );
}
