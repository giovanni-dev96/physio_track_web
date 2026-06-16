import { PrismaClient } from './generated/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

// Fixed ids so re-running the seed updates the same rows instead of
// inserting duplicates (Employee has no natural unique key).
const EMPLOYEES = [
  { id: "emp_alice", name: "Alice Johnson" },
  { id: "emp_bruno", name: "Bruno Costa" },
  { id: "emp_carla", name: "Carla Mendes" },
  { id: "emp_diego", name: "Diego Ferreira" },
];

const DEVICES = [
  { serialNumber: "DEV-0001", model: "PhysioBand X1" },
  { serialNumber: "DEV-0002", model: "PhysioBand X1" },
  { serialNumber: "DEV-0003", model: "PhysioBand X2" },
  { serialNumber: "DEV-0004", model: "PhysioBand X2" },
  { serialNumber: "DEV-0005", model: "PhysioBand Pro" },
];

async function main() {
  console.log('Start seeding...');

  const passwordHash = await bcrypt.hash('password123', 10);

  const manager = await prisma.manager.upsert({
    where: { email: 'admin@example.com' },
    update: { name: 'Admin', passwordHash },
    create: {
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash,
    },
  });

  console.log(`Seeded manager: ${manager.email}`);

  // Employees all belong to the manager seeded above.
  for (const employee of EMPLOYEES) {
    await prisma.employee.upsert({
      where: { id: employee.id },
      update: { name: employee.name, managerId: manager.id },
      create: { id: employee.id, name: employee.name, managerId: manager.id },
    });
    console.log(`Seeded employee: ${employee.name}`);
  }

  // Devices are seeded unassigned — no DeviceAssignment rows are created.
  for (const device of DEVICES) {
    const seeded = await prisma.device.upsert({
      where: { serialNumber: device.serialNumber },
      update: { model: device.model, isActive: true },
      create: {
        serialNumber: device.serialNumber,
        model: device.model,
        isActive: true,
      },
    });
    console.log(`Seeded device: ${seeded.serialNumber} (id: ${seeded.id})`);
  }

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
