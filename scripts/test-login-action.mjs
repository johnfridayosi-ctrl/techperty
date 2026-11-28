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
    const authActions = await jiti.import("../src/actions/auth.ts");
    console.log("Calling loginAction with wrong credentials...");
    const result = await authActions.loginAction({
      email: "johnfridayosi@gmail.com",
      password: "wrongpassword",
    });
    console.log("Result for wrong password:", result);

    console.log("Calling loginAction with correct admin credentials...");
    const result2 = await authActions.loginAction({
      email: "johnfridayosi@gmail.com",
      password: "@O$inachi",
    });
    console.log("Result for correct admin password:", result2);
  } catch (err) {
    console.error("Caught error calling loginAction:", err);
  }
}

main();
