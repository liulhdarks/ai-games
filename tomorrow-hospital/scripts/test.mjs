import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const suites = [
  "simulation", "software", "continuity", "crowd", "challenges",
  "equipment", "portable", "motion", "architect", "campus",
];
for (const suite of suites) {
  console.log("\nRunning " + suite);
  execFileSync(process.execPath, ["tests/" + suite + ".cjs"], { cwd: root, stdio: "inherit" });
}
console.log("\nAll " + suites.length + " suites passed.");
