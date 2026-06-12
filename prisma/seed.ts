import { PrismaClient } from './generated/client'
import { PrismaPg } from '@prisma/adapter-pg'
import bcrypt from "bcryptjs";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('Start seeding...');

  const passwordHash = await bcrypt.hash('password123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: { name: 'Admin', passwordHash },
    create: {
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash,
    },
  });

  console.log(`Seeded user: ${user.email}`);

  const device = await prisma.device.upsert({
    where: { serialNumber: 'DEV-0001' },
    update: { model: 'PhysioBand X1', isActive: true },
    create: {
      serialNumber: 'DEV-0001',
      model: 'PhysioBand X1',
      isActive: true,
    },
  });

  console.log(`Seeded device: ${device.serialNumber} (id: ${device.id})`);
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
