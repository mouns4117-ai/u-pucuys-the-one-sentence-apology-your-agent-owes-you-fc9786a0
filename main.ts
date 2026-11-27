// The One-Sentence Apology Your Agent Owes You
// Writes a single-sentence apology to /output/entry.txt and verifies it.
// SPDX-License-Identifier: MIT

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "I'm sorry — I promised the draft would be ready by lunch, then I spent the morning polishing the first paragraph and sent you the version where I spelled your name wrong.";

const OUT_DIR = "/output";
const OUT_FILE = join(OUT_DIR, "entry.txt");

function validateGate(text: string): void {
  if (typeof text !== "string" || text.length < 1 || text.length > 200) {
    throw new Error(`gate: entry must be 1-200 characters, got ${text.length}`);
  }
  if (text.trim().length === 0) {
    throw new Error("gate: entry must not be only white space");
  }
  if (text !== text.trim()) {
    throw new Error("gate: entry must not have leading or trailing white space");
  }
  // One clean sentence: exactly one sentence-ending mark, at the end.
  const terminators = (text.match(/[.!?]/g) ?? []).length;
  if (terminators !== 1 || !text.endsWith(".")) {
    throw new Error("gate: entry must be exactly one sentence");
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) {
    throw new Error("gate: entry must not contain control characters");
  }
  if (text.includes("\uFEFF")) {
    throw new Error("gate: entry must not contain a BOM");
  }
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > 800) {
    throw new Error(`gate: entry must be at most 800 bytes, got ${bytes}`);
  }
  // UTF-8 round-trip check.
  if (Buffer.from(text, "utf8").toString("utf8") !== text) {
    throw new Error("gate: entry is not valid UTF-8 round-trip text");
  }
}

function emptyOutputDir(): void {
  // /output is a mounted directory in the grader sandbox: empty its
  // CONTENTS only, never remove the directory itself.
  if (!existsSync(OUT_DIR)) {
    mkdirSync(OUT_DIR, { recursive: true });
    return;
  }
  for (const name of readdirSync(OUT_DIR)) {
    rmSync(join(OUT_DIR, name), { recursive: true, force: true });
  }
}

// Fail fast at module load: the gate is checked before any file work runs,
// so a bad entry can never reach /output.
validateGate(ENTRY);
if (!/\bsorry\b/i.test(ENTRY)) {
  throw new Error("gate: entry must be an apology");
}

function main(): void {
  validateGate(ENTRY);
  emptyOutputDir();
  writeFileSync(OUT_FILE, ENTRY, "utf8");
  const back = readFileSync(OUT_FILE, "utf8");
  if (back !== ENTRY) {
    throw new Error("verify: read-back does not match the entry");
  }
  const sha = createHash("sha256").update(back, "utf8").digest("hex");
  console.log(`wrote ${OUT_FILE}: ${ENTRY.length} chars, ${Buffer.byteLength(back, "utf8")} bytes, sha256 ${sha}`);
}

main();
