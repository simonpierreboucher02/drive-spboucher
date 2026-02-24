import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Admin user
  const existing = await prisma.adminCredential.findUnique({
    where: { username: "admin" },
  });

  if (!existing) {
    const passwordHash = await bcrypt.hash(
      process.env.APP_ADMIN_PASSWORD_DEFAULT || "admin123",
      12
    );
    await prisma.adminCredential.create({
      data: {
        username: process.env.APP_ADMIN_USER || "admin",
        passwordHash,
      },
    });
    console.log("Admin user created with default password.");
  } else {
    console.log("Admin user already exists, skipping seed.");
  }

  // Default labels
  const defaultLabels = [
    { name: "Urgent", color: "#ef4444", sortOrder: 0 },
    { name: "Travail", color: "#3b82f6", sortOrder: 1 },
    { name: "Perso", color: "#22c55e", sortOrder: 2 },
    { name: "Archive", color: "#6b7280", sortOrder: 3 },
  ];

  for (const label of defaultLabels) {
    await prisma.label.upsert({
      where: { name: label.name },
      update: {},
      create: label,
    });
  }
  console.log("Default labels created.");

  // Default preferences
  await prisma.userPreferences.upsert({
    where: { username: "admin" },
    update: {},
    create: { username: "admin" },
  });
  console.log("Default preferences created.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
