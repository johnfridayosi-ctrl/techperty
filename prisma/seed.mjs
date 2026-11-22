import { prisma } from "../src/lib/prisma.js";
import { ensureStarterContent } from "../src/lib/starter-content.js";

async function main() {
  console.log("Seeding starter content into techperty MySQL database...");
  await ensureStarterContent();
  console.log("Starter content seeded successfully!");
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
