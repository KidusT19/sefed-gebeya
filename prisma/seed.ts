import { PrismaClient } from "@prisma/client";
import { hashPassword, normalizeEthiopianPhone } from "../src/lib/auth";
import { DEFAULT_CATEGORIES } from "../src/lib/categories";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Sefed Market categories...");

  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, iconName: cat.iconName },
      create: cat,
    });
  }

  // Optional initial admin account when ADMIN_EMAIL and ADMIN_PASSWORD are provided
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminPhone = normalizeEthiopianPhone(process.env.ADMIN_PHONE || "+251900000000");

  if (adminEmail && adminPassword && adminPassword.length >= 6) {
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: adminEmail }, { phone: adminPhone }] },
    });

    if (!existing) {
      await prisma.user.create({
        data: {
          name: process.env.ADMIN_NAME || "Sefed Operations Admin",
          email: adminEmail,
          phone: adminPhone,
          passwordHash: hashPassword(adminPassword),
          role: "ADMIN",
          city: "Addis Ababa",
          kebele: "Bole",
          landmark: "Sefed HQ",
          verificationStatus: "VERIFIED",
          rating: 5.0,
          completedTrades: 0,
        },
      });
      console.log(`Seeded admin account: ${adminEmail}`);
    }
  }

  console.log("Seed completed cleanly.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
