#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { checkSource } from "./checker.js";

function printHelp(): void {
  console.log(`TypeHuman (th) v0.1.0 — Phase 1 Compiler CLI

Usage:
  th check <file.th>    Validate .th syntax rules and print deterministic AST hash
  th graph <file.th>    Emit a JSON knowledge graph summary for the file
  th --help             Show this help message
`);
}

const args = process.argv.slice(2);
const command = args[0];

if (!command || command === "--help" || command === "-h") {
  printHelp();
  process.exit(0);
}

const target = args[1];
if (!target) {
  console.error("Error: Missing <file.th> argument.");
  process.exit(1);
}

const baseDir = process.env.INIT_CWD || process.cwd();
const resolved = path.resolve(baseDir, target);
if (!fs.existsSync(resolved)) {
  console.error(`Error: File not found: ${resolved}`);
  process.exit(1);
}

const source = fs.readFileSync(resolved, "utf8");
const result = checkSource(resolved, source);

if (command === "check") {
  if (!result.ok) {
    for (const d of result.diagnostics) {
      console.error(`${target}:${d.line}:${d.column} [${d.code}] ${d.message}`);
    }
    process.exit(1);
  }
  console.log(`OK ${target}`);
  console.log(`AST Hash (sha256): ${result.astHash}`);
  console.log(`Functions: ${result.functions.join(", ") || "(none)"}`);
  process.exit(0);
}

if (command === "graph") {
  console.log(
    JSON.stringify(
      {
        file: target,
        ok: result.ok,
        astHash: result.astHash,
        functions: result.functions,
        diagnostics: result.diagnostics
      },
      null,
      2
    )
  );
  process.exit(result.ok ? 0 : 1);
}

console.error(`Unknown command: ${command}`);
printHelp();
process.exit(1);
