import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || process.argv[2];
  const rawPassword = process.env.ADMIN_PASSWORD || process.argv[3];
  const name = process.env.ADMIN_NAME || process.argv[4] || "Administrator";
  const role = "admin";

  if (!email || !rawPassword) {
    console.error("Usage: node scripts/seed-admin.mjs <email> <password> [name] or set ADMIN_EMAIL and ADMIN_PASSWORD env vars.");
    process.exit(1);
  }

  const hashedPassword = hashPassword(rawPassword);

  console.log(`Seeding admin account: ${email}...`);

  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name,
      password: hashedPassword,
      role,
      openId: `admin_${email.split("@")[0]}`,
      lastSignedIn: new Date(),
    },
    update: {
      password: hashedPassword,
      role,
      name,
      lastSignedIn: new Date(),
    },
  });

  await prisma.profile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      fullName: name,
      location: "Nigeria",
      interests: "Admin, Technology, Business Growth",
      businessStage: "Established",
      completionPct: 100,
    },
    update: {
      fullName: name,
      completionPct: 100,
    },
  });

  await prisma.pointsAccount.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      balance: 2500,
      lifetimeEarned: 2500,
    },
    update: {},
  });

  console.log(`Admin user successfully seeded!`);
  console.log(`ID: ${user.id}`);
  console.log(`Email: ${user.email}`);
  console.log(`Role: ${user.role}`);
  console.log(`Password set for: ${rawPassword}`);
}

seedAdmin()
  .catch((e) => {
    console.error("Error seeding admin:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
