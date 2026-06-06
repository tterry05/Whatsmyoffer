import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

execFileSync(
  "npx",
  ["vitest", "run", "tests/unit/demo-math-reconcile.test.ts"],
  {
    cwd: root,
    stdio: "inherit",
    shell: true,
  }
);
