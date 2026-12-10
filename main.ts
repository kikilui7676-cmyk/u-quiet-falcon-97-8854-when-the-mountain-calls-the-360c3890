// When the Mountain Calls — entry point for the program/v1 grader.
// Copies the static game and its screenshots into the output directory.
// Node 22+, no dependencies. Run: node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here: string = dirname(fileURLToPath(import.meta.url));
const out: string = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(out, { recursive: true });
// Clear the contents only — never delete the output directory itself.
for (const name of readdirSync(out)) {
  rmSync(join(out, name), { recursive: true, force: true });
}
for (const dir of ["game", "screenshots"]) {
  const src = join(here, dir);
  if (existsSync(src)) cpSync(src, join(out, dir), { recursive: true });
}
console.log(`When the Mountain Calls -> ${out} (open game/index.html)`);
