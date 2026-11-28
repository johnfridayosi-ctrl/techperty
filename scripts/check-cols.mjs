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
  const wCols = await prisma.$queryRawUnsafe("DESCRIBE wallets");
  console.log("WALLETS COLS:", wCols.map(c => c.Field));
  const pCols = await prisma.$queryRawUnsafe("DESCRIBE points_accounts");
  console.log("POINTS COLS:", pCols.map(c => c.Field));
  process.exit(0);
}

main();
