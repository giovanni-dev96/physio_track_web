// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Manager {
  id           String     @id @default(cuid())
  name         String
  email        String     @unique
  passwordHash String
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  employees    Employee[]
}

model Employee {
  id        String   @id @default(cuid())
  name      String
  email     String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  managerId String
  manager   Manager  @relation(fields: [managerId], references: [id])

  deviceAssignments DeviceAssignment[]
}

model Device {
  id           String   @id @default(cuid())
  serialNumber String   @unique
  model        String
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  assignments  DeviceAssignment[]
  readings     HealthReading[]
}

model DeviceAssignment {
  id           String    @id @default(cuid())
  assignedAt   DateTime  @default(now())
  unassignedAt DateTime?

  deviceId   String
  device     Device   @relation(fields: [deviceId], references: [id])

  employeeId String
  employee   Employee @relation(fields: [employeeId], references: [id])

  @@index([deviceId, assignedAt])
  @@index([employeeId])
}

model HealthReading {
  id          String   @id @default(cuid())
  heartRate   Float?
  bloodOxygen Float?
  bodyTemp    Float?
  steps       Int?
  recordedAt  DateTime @default(now())

  deviceId String
  device   Device @relation(fields: [deviceId], references: [id])

  @@index([deviceId, recordedAt])
}