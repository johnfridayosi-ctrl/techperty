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
  try {
    const rewards = await jiti.import("../src/actions/rewards.ts");
    const member = await jiti.import("../src/actions/member.ts");
    console.log("Imported rewards and member actions.");
  } catch (err) {
    console.error("Error importing actions:", err);
  }
}

main();
