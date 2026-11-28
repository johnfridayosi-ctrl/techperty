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

await jiti.import("./test-financial-rewards.ts");
