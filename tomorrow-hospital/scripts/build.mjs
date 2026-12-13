import { execFileSync } from "node:child_process";
import { chmod, copyFile, readFile, mkdtemp, rename, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const engine = join(root, "vendor", "babylonjs");
const digest = createHash("sha256").update(await readFile(join(engine, "babylon.js"))).digest("hex");
if (digest !== "e17822cbf5ea6214c5c07024af6c237f65d2575bd1a5cc390025a6a299c6e4f8") {
  throw new Error("Babylon.js 8.50.0 checksum mismatch");
}
const output = join(root, "dist");

// Stage only deployable files. A failed copy or syntax check keeps the last build.
const stage = await mkdtemp(join(root, ".build-"));
try {
  for (const name of ["index.html", "game.js"]) {
    await copyFile(join(root, "src", name), join(stage, name));
  }
  for (const name of ["babylon.js", "NOTICE.md", "license.md"]) {
    await copyFile(join(engine, name), join(stage, name));
  }
  execFileSync(process.execPath, ["--check", join(stage, "game.js")], { stdio: "inherit" });
  await chmod(stage, 0o755);
  await rm(output, { recursive: true, force: true });
  await rename(stage, output);
  console.log("Built dist/ with Babylon.js 8.50.0");
} finally {
  await rm(stage, { recursive: true, force: true });
}
