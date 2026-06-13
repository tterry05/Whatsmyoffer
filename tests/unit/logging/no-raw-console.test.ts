import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const CONSOLE_RE = /\bconsole\.(log|info|warn|error|debug)\s*\(/;

function collectTsFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry === "node_modules" || entry === ".next" || entry === "dist") continue;
      collectTsFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

const SERVER_SCAN_ROOTS = ["app", "lib", "trigger", "proxy.ts"].map((p) => join(ROOT, p));

function serverFiles(): string[] {
  const files: string[] = [];
  for (const root of SERVER_SCAN_ROOTS) {
    try {
      const st = statSync(root);
      if (st.isFile()) {
        files.push(root);
      } else {
        collectTsFiles(root, files);
      }
    } catch {
      // path may not exist in all checkouts
    }
  }
  return files;
}

describe("no raw console in server code", () => {
  it("only lib/logging/logger.ts uses console.*", () => {
    const allowed = join(ROOT, "lib/logging/logger.ts").replace(/\\/g, "/");
    const violations: string[] = [];

    for (const file of serverFiles()) {
      const normalized = file.replace(/\\/g, "/");
      if (normalized === allowed) continue;
      const content = readFileSync(file, "utf8");
      if (CONSOLE_RE.test(content)) {
        violations.push(normalized.replace(ROOT.replace(/\\/g, "/") + "/", ""));
      }
    }

    expect(violations).toEqual([]);
  });
});
