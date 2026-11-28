import { createJiti } from "jiti";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(import.meta.url, {
  alias: {
    "@": path.resolve(__dirname, "../src"),
    "@shared": path.resolve(__dirname, "../src/shared"),
  },
});

async function main() {
  const { prisma } = await jiti.import("../src/lib/prisma.ts");
  const users = await prisma.user.findMany({
    select: { id: true, email: true, openId: true, role: true },
  });
  console.log("USERS:", users);
  process.exit(0);
}

main();
