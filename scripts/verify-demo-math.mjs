/**
 * verify-demo-math.mjs — Asserts internal reconciliation for all 19 pins.
 *
 * Verifies: grossPackage + sum(adjustments) === displayed adjusted value
 * in both map-data.ts (via direct import) and data.ts (persona stacks).
 *
 * Run: node scripts/verify-demo-math.mjs
 * Exit code 0 = all pins pass, 1 = at least one failure.
 */

import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

// ── Parse map-data.ts ─────────────────────────────────────────────────

const mapSrc = readFileSync(resolve(root, "lib/map-data.ts"), "utf-8");

/**
 * Extract all makeProfile calls from map-data.ts source.
 * Returns { [personaId]: { [pinLabel]: { gross, adjustments: number[], adjusted } } }
 */
function parseMapProfiles(src) {
  const profiles = {};
  // Match persona blocks: personaId: { ... }
  const personaRegex = /^\s{2}(\w+):\s*\{/gm;
  const personas = [];
  let m;
  while ((m = personaRegex.exec(src)) !== null) {
    personas.push({ id: m[1], start: m.index });
  }

  for (let i = 0; i < personas.length; i++) {
    const persona = personas[i];
    const nextStart = i + 1 < personas.length ? personas[i + 1].start : src.length;
    const block = src.slice(persona.start, nextStart);
    profiles[persona.id] = {};

    // Match pin entries: "Pin Label": makeProfile(...)
    const pinRegex = /"([^"]+)":\s*makeProfile\(\s*/g;
    let pm;
    while ((pm = pinRegex.exec(block)) !== null) {
      const pinLabel = pm[1];
      const argsStart = pm.index + pm[0].length;

      // Find the closing '),\n' for this makeProfile call
      let depth = 1;
      let pos = argsStart;
      while (depth > 0 && pos < block.length) {
        if (block[pos] === "(") depth++;
        if (block[pos] === ")") depth--;
        pos++;
      }
      const argsStr = block.slice(argsStart, pos - 1);

      // Extract numeric arguments (gross, then after summary/signals/sourceNotes: taxes, col, benefits, flex)
      // The args order is: grossPackage, summary, signals[], sourceNotes[], taxes, col, benefits, flex
      // We need the first number and the last four numbers

      // Get the gross (first argument - a number)
      const grossMatch = argsStr.match(/^\s*(\d[\d_]*)/);
      if (!grossMatch) continue;
      const gross = Number(grossMatch[1].replace(/_/g, ""));

      // Get the last four numeric arguments (taxes, col, benefits, flex)
      // These are the trailing comma-separated numbers before the closing paren
      const trailingNumbers = [];
      const lines = argsStr.split("\n");
      for (const line of lines.reverse()) {
        const trimmed = line.trim();
        const nm = trimmed.match(/^(-?\d[\d_]*)\s*,?\s*$/);
        if (nm) {
          trailingNumbers.unshift(Number(nm[1].replace(/_/g, "")));
        } else if (trailingNumbers.length > 0) {
          break;
        }
      }

      if (trailingNumbers.length >= 4) {
        const [taxes, col, benefits, flex] = trailingNumbers.slice(-4);
        const adjusted = gross + taxes + col + benefits + flex;
        profiles[persona.id][pinLabel] = {
          gross,
          adjustments: [taxes, col, benefits, flex],
          adjusted,
        };
      }
    }
  }
  return profiles;
}

// ── Parse data.ts stack values ────────────────────────────────────────

const dataSrc = readFileSync(resolve(root, "lib/data.ts"), "utf-8");

function parseStackValues(src) {
  const stacks = {};
  // Find persona blocks with id
  const idRegex = /id:\s*"(\w+)"/g;
  let im;
  while ((im = idRegex.exec(src)) !== null) {
    const personaId = im[1];
    stacks[personaId] = {};

    // Find the stack array for this persona
    const stackStart = src.indexOf("stack:", im.index);
    if (stackStart === -1) continue;
    const stackEnd = src.indexOf("],", stackStart);
    const stackBlock = src.slice(stackStart, stackEnd);

    // Extract label and value pairs
    const entryRegex = /label:\s*"([^"]+)",\s*value:\s*"([^"]+)"/g;
    let em;
    while ((em = entryRegex.exec(stackBlock)) !== null) {
      // Parse currency value
      const rawValue = em[2];
      const normalized = rawValue.trim().toLowerCase();
      const multiplier = normalized.includes("k") ? 1000 : 1;
      const numeric = Number(normalized.replace(/[^0-9.-]/g, "")) * multiplier;
      stacks[personaId][em[1]] = numeric;
    }
  }

  // Also parse pins for each persona (label + value)
  const pins = {};
  const personaBlocks = src.split(/\{\s*id:\s*"/);
  for (const block of personaBlocks.slice(1)) {
    const idEnd = block.indexOf('"');
    const personaId = block.slice(0, idEnd);
    pins[personaId] = {};

    const pinsStart = block.indexOf("pins:");
    if (pinsStart === -1) continue;
    const pinsEnd = block.indexOf("],", pinsStart);
    const pinsBlock = block.slice(pinsStart, pinsEnd);

    const pinRegex = /label:\s*"([^"]+)",\s*location:\s*"[^"]+",\s*value:\s*"([^"]+)"/g;
    let pm;
    while ((pm = pinRegex.exec(pinsBlock)) !== null) {
      const normalized = pm[2].trim().toLowerCase();
      const multiplier = normalized.includes("k") ? 1000 : 1;
      const numeric = Number(normalized.replace(/[^0-9.-]/g, "")) * multiplier;
      pins[personaId][pm[1]] = numeric;
    }
  }

  return { stacks, pins };
}

// ── Run checks ────────────────────────────────────────────────────────

const mapProfiles = parseMapProfiles(mapSrc);
const { stacks, pins } = parseStackValues(dataSrc);

let failures = 0;
let passes = 0;

console.log("╔══════════════════════════════════════════════════════════════╗");
console.log("║          Demo Data Reconciliation Check                     ║");
console.log("╚══════════════════════════════════════════════════════════════╝");
console.log("");

for (const [personaId, personaPins] of Object.entries(mapProfiles)) {
  console.log(`─── ${personaId.toUpperCase()} ───`);

  for (const [pinLabel, profile] of Object.entries(personaPins)) {
    const stackValue = stacks[personaId]?.[pinLabel];
    const pinValue = pins[personaId]?.[pinLabel];

    // Check 1: Internal reconciliation (gross + adjustments = computed adjusted)
    const computedAdjusted = profile.adjusted;

    // Check 2: Stack value matches computed adjusted
    const stackMatch = stackValue !== undefined && Math.abs(stackValue - computedAdjusted) < 1;

    // Check 3: Pin value matches computed adjusted (pins often use rounded 'k' values)
    const pinMatch = pinValue !== undefined && Math.abs(pinValue - computedAdjusted) < 500;

    const status = stackMatch && pinMatch ? "✅ PASS" : "❌ FAIL";
    if (stackMatch && pinMatch) {
      passes++;
    } else {
      failures++;
    }

    console.log(
      `  ${status} | ${pinLabel.padEnd(12)} | gross=${profile.gross} + [${profile.adjustments.join(", ")}] = ${computedAdjusted}` +
      ` | stack=${stackValue ?? "MISSING"} | pin=${pinValue ?? "MISSING"}`
    );
  }
  console.log("");
}

console.log("════════════════════════════════════════════════════════════════");
console.log(`  ${passes} passed, ${failures} failed`);
console.log("════════════════════════════════════════════════════════════════");

if (failures > 0) {
  process.exit(1);
} else {
  console.log(`\n  All ${passes} pins reconcile. ✅\n`);
  process.exit(0);
}
