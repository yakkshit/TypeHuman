#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { checkSource } from "./checker.js";
import { compileSource } from "./compiler.js";
import {
  generateKeyPair,
  getDefaultKeyDir,
  SignatureRecord,
  signAstHash,
  verifyAstSignature
} from "./provenance.js";

function printHelp(): void {
  console.log(`TypeHuman (th) v0.1.0 — Phase 1 Compiler & Provenance CLI

Usage:
  th run <file.th>      Compile and execute a .th file
  th check <file.th>    Validate .th syntax rules and print deterministic AST hash
  th graph <file.th>    Emit a JSON knowledge graph summary for the file
  th keygen             Generate an Ed25519 human signing key in ~/.typehuman/keys
  th sign <file.th>     Sign a .th file's AST hash (writes <file.th>.sig)
  th verify <file.th>   Verify a .th file's human signature against its AST hash
  th --help             Show this help message
`);
}

const args = process.argv.slice(2);
const command = args[0];

if (!command || command === "--help" || command === "-h") {
  printHelp();
  process.exit(0);
}

if (command === "keygen") {
  const { privateKeyPath, publicKeyPath } = generateKeyPair();
  console.log(`Generated Ed25519 keypair:`);
  console.log(`  Private (keep secret): ${privateKeyPath}`);
  console.log(`  Public:                ${publicKeyPath}`);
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

if (command === "check") {
  const result = checkSource(resolved, source);
  if (!result.ok) {
    for (const d of result.diagnostics) {
      console.error(`${target}:${d.line}:${d.column} [${d.code}] ${d.message}`);
    }
    process.exit(1);
  }
  console.log(`OK ${target}`);
  console.log(`Capabilities: ${JSON.stringify(result.capabilities)}`);
  console.log(`AST Hash (sha256): ${result.astHash}`);
  console.log(`Functions: ${result.functions.join(", ") || "(none)"}`);
  process.exit(0);
}

if (command === "run") {
  const compiled = compileSource(resolved, source);
  if (!compiled.check.ok) {
    for (const d of compiled.check.diagnostics) {
      console.error(`${target}:${d.line}:${d.column} [${d.code}] ${d.message}`);
    }
    process.exit(1);
  }
  const runtimeGlobals = {
    console,
    print: (...msg: unknown[]) => console.log(...msg)
  };
  vm.runInNewContext(compiled.jsCode, runtimeGlobals, { filename: resolved });
  process.exit(0);
}

if (command === "graph") {
  const result = checkSource(resolved, source);
  console.log(
    JSON.stringify(
      {
        file: target,
        ok: result.ok,
        capabilities: result.capabilities,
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

if (command === "sign") {
  const result = checkSource(resolved, source);
  if (!result.ok) {
    console.error("Cannot sign file with syntax/rule errors. Run `th check` first.");
    process.exit(1);
  }
  const keyDir = getDefaultKeyDir();
  const privPath = path.join(keyDir, "default.pem");
  const pubPath = path.join(keyDir, "default.pub.pem");
  if (!fs.existsSync(privPath) || !fs.existsSync(pubPath)) {
    console.error("No signing key found. Run `th keygen` first.");
    process.exit(1);
  }
  const signer = process.env.USER || os.userInfo().username || "human";
  const record = signAstHash(
    target,
    result.astHash,
    signer,
    fs.readFileSync(privPath, "utf8"),
    fs.readFileSync(pubPath, "utf8")
  );
  const sigPath = `${resolved}.sig`;
  fs.writeFileSync(sigPath, JSON.stringify(record, null, 2));
  console.log(`Signed ${target} -> ${target}.sig (AST: ${result.astHash.slice(0, 12)}...)`);
  process.exit(0);
}

if (command === "verify") {
  const sigPath = `${resolved}.sig`;
  if (!fs.existsSync(sigPath)) {
    console.error(`AI_UNVERIFIED: Missing signature file ${target}.sig`);
    process.exit(1);
  }
  const result = checkSource(resolved, source);
  if (!result.ok) {
    console.error("File has syntax/rule errors.");
    process.exit(1);
  }
  const record = JSON.parse(fs.readFileSync(sigPath, "utf8")) as SignatureRecord;
  const check = verifyAstSignature(record, result.astHash);
  if (!check.valid) {
    console.error(`UNVERIFIED: ${check.reason}`);
    process.exit(1);
  }
  console.log(`VERIFIED: ${check.reason} (${record.signedAt})`);
  process.exit(0);
}

console.error(`Unknown command: ${command}`);
printHelp();
process.exit(1);
