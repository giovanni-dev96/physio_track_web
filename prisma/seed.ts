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

  console.log(`Seeded manager: ${user.email}`);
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
