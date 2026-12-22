#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { checkSource } from "./checker.js";
import { compileSource } from "./compiler.js";
import { dec, Decimal } from "./decimal.js";
import { TH_MATH } from "./math.js";
import { CapabilityError, createSandboxedOs, loadProjectPermissions } from "./sandbox.js";
import { listAdapters } from "./adapters.js";
import { buildKnowledgeGraph } from "./graph.js";
import {
  generateKeyPair,
  getDefaultKeyDir,
  SignatureRecord,
  signAstHash,
  verifyAstSignature
} from "./provenance.js";

function printHelp(): void {
  console.log(`TypeHuman (th) v0.3.1

Core (everyday use):
  th <file.th>          Run a .th file
  th test <file.th>     Run built-in \`test "..." { ... }\` blocks
  th check <file.th>    Check syntax rules & complexity (supports --json)
  th debug <file.th>    Run with Time & Space (memory) trace

Optional tools (stored cleanly in .typehuman/):
  th graph <file.th>    Print Knowledge Graph JSON
  th adapters           List installed polyglot language plugins
  th keygen             Create encrypted human key (auto-trusted)
  th sign <file.th>     Sign file AST with your passphrase
  th verify <file.th>   Verify human signature
`);
}

const args = process.argv.slice(2);
const jsonFlag = args.includes("--json");
const positional = args.filter((a) => a !== "--json");
let command = positional[0];
let target = positional[1];

// Support `th <file.th>` shorthand
if (command && command.endsWith(".th") && !target) {
  target = command;
  command = "run";
}

if (!command || command === "--help" || command === "-h") {
  printHelp();
  process.exit(0);
}

function promptPassphrase(promptText: string): Promise<string> {
  if (!process.stdin.isTTY) {
    console.error(
      "SECURITY_BLOCK: `th keygen` and `th sign` require an interactive human terminal (TTY) + passphrase."
    );
    process.exit(1);
  }
  return new Promise((resolve) => {
    process.stdout.write(promptText);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    if (stdin.setRawMode) stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (ch: string) => {
      if (ch === "\n" || ch === "\r" || ch === "\u0004") {
        if (stdin.setRawMode) stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
      } else if (ch === "\u0003") {
        process.exit(1);
      } else if (ch === "\u007f" || ch === "\b") {
        if (value.length > 0) value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

function getSigPath(baseDir: string, targetFile: string): string {
  const safeName = targetFile.replace(/[^A-Za-z0-9._-]/g, "_");
  return path.join(baseDir, ".typehuman", "sigs", `${safeName}.sig.json`);
}

function getTrustedKeysPath(startDir: string): string {
  let cur = path.resolve(startDir);
  while (true) {
    const candidate = path.join(cur, ".typehuman", "trusted.json");
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(cur);
    if (parent === cur) return path.join(startDir, ".typehuman", "trusted.json");
    cur = parent;
  }
}

function loadTrustedFingerprints(startDir: string): Set<string> | null {
  const trustedPath = getTrustedKeysPath(startDir);
  if (!fs.existsSync(trustedPath)) return null;
  const data = JSON.parse(fs.readFileSync(trustedPath, "utf8")) as {
    keys?: Array<{ fingerprint: string }>;
  };
  return new Set((data.keys ?? []).map((k) => k.fingerprint));
}

async function main(): Promise<void> {
if (command === "adapters") {
  console.log("Installed TypeHuman language plugins:");
  for (const a of listAdapters()) {
    console.log(`  - ${a.name}.run(...)  ${a.description}`);
  }
  process.exit(0);
}

if (command === "keygen") {
  const pass = await promptPassphrase("Enter a secret passphrase to encrypt your human key: ");
  if (pass.length < 6) {
    console.error("Error: Passphrase must be at least 6 characters.");
    process.exit(1);
  }
  const { privateKeyPath, publicKeyPath, fingerprint } = generateKeyPair(undefined, pass);
  const baseDir = process.env.INIT_CWD || process.cwd();
  const trustedPath = getTrustedKeysPath(baseDir);
  fs.mkdirSync(path.dirname(trustedPath), { recursive: true });
  const existing = fs.existsSync(trustedPath)
    ? (JSON.parse(fs.readFileSync(trustedPath, "utf8")) as { keys: Array<{ signer: string; fingerprint: string }> })
    : { keys: [] };
  const signer = process.env.USER || os.userInfo().username || "human";
  if (!existing.keys.some((k) => k.fingerprint === fingerprint)) {
    existing.keys.push({ signer, fingerprint });
    fs.writeFileSync(trustedPath, JSON.stringify(existing, null, 2));
  }
  console.log(`Human key ready & auto-trusted in .typehuman/trusted.json`);
  console.log(`  Private (AES-256): ${privateKeyPath}`);
  console.log(`  Public:            ${publicKeyPath}`);
  process.exit(0);
}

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
  if (jsonFlag) {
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

if (command === "run" || command === "debug" || command === "test") {
  const isDebug = command === "debug";
  const isTest = command === "test";
  const compiled = compileSource(resolved, source);
  if (!compiled.check.ok) {
    for (const d of compiled.check.diagnostics) {
      console.error(`${target}:${d.line}:${d.column} [${d.code}] ${d.message}`);
    }
    process.exit(1);
  }
  const projectPerms = loadProjectPermissions(baseDir, target);
  const effectiveCaps = {
    fs: compiled.check.capabilities.fs !== false ? compiled.check.capabilities.fs : (projectPerms.fs ?? false),
    net: compiled.check.capabilities.net || Boolean(projectPerms.net),
    exec: compiled.check.capabilities.exec || Boolean(projectPerms.exec)
  };
  if (isDebug) {
    console.log(`[th debug] file=${target}`);
    console.log(`[th debug] capabilities=${JSON.stringify(effectiveCaps)}`);
    console.log(`[th debug] astHash=${compiled.check.astHash.slice(0, 12)}...`);
  }
  const logs: string[] = [];
  const adapterBindings: Record<string, { run: (code: string, input?: unknown) => unknown }> = {};
  for (const adapter of listAdapters()) {
    adapterBindings[adapter.name] = {
      run: (code: string, input: unknown = {}) => {
        if (!effectiveCaps.exec) {
          throw new CapabilityError(
            "exec",
            `Polyglot bridge \`${adapter.name}.run()\` is disabled. Add \`allow { exec: true }\` to permit it.`
          );
        }
        const t0 = performance.now();
        const out = adapter.run(code, input, { cacheRoot: baseDir });
        if (isDebug) {
          console.log(
            `[th debug] ${adapter.name}.run completed in ${(performance.now() - t0).toFixed(2)}ms`
          );
        }
        return out;
      }
    };
  }

  const recordedTests: Array<{ name: string; fn: () => void }> = [];
  const runtimeGlobals = {
    console: {
      log: (...msg: unknown[]) => {
        const line = msg.map((m) => String(m)).join(" ");
        if (jsonFlag) logs.push(line);
        else console.log(...msg);
      }
    },
    print: (...msg: unknown[]) => {
      const line = msg.map((m) => String(m)).join(" ");
      if (jsonFlag) logs.push(line);
      else console.log(...msg);
    },
    assert: (cond: unknown, message = "Assertion failed") => {
      if (!cond) throw new Error(message);
    },
    __th_test: (name: string, fn: () => void) => {
      if (isTest) recordedTests.push({ name, fn });
    },
    ...TH_MATH,
    dec,
    Decimal,
    os: createSandboxedOs(effectiveCaps, baseDir),
    ...adapterBindings
  };
  try {
    const startMem = process.memoryUsage().heapUsed;
    const startTime = performance.now();
    const hardenedCtx = vm.createContext(runtimeGlobals, {
      codeGeneration: { strings: false, wasm: false }
    });
    vm.runInContext(compiled.jsCode, hardenedCtx, {
      filename: resolved,
      timeout: 10000
    });
    if (isTest) {
      let passed = 0;
      let failed = 0;
      for (const t of recordedTests) {
        try {
          t.fn();
          passed++;
          console.log(`  ✓ ${t.name}`);
        } catch (err) {
          failed++;
          const msg = err instanceof Error ? err.message : String(err);
          console.error(`  ✗ ${t.name} — ${msg}`);
        }
      }
      console.log(`\n${passed} passed, ${failed} failed (${recordedTests.length} total)`);
      process.exit(failed > 0 ? 1 : 0);
    }
    if (isDebug) {
      const elapsedMs = (performance.now() - startTime).toFixed(2);
      const heapDeltaKb = ((process.memoryUsage().heapUsed - startMem) / 1024).toFixed(1);
      console.log(`[th debug] total time=${elapsedMs}ms · space(heap delta)=${heapDeltaKb}KB`);
    }
    if (jsonFlag) {
      console.log(
        JSON.stringify({
          ok: true,
          file: target,
          astHash: compiled.check.astHash,
          capabilities: compiled.check.capabilities,
          output: logs
        })
      );
    }
  } catch (err) {
    const e = err instanceof Error ? err : new Error(String(err));
    if (jsonFlag) {
      console.log(JSON.stringify({ ok: false, error: `${e.name}: ${e.message}` }));
    } else {
      console.error(`[th runtime error] ${e.name}: ${e.message}`);
      if (isDebug && e.stack) {
        console.error(e.stack);
      }
    }
    process.exit(1);
  }
  process.exit(0);
}

if (command === "graph") {
  const graph = buildKnowledgeGraph(target, source);
  console.log(JSON.stringify(graph, null, 2));
  process.exit(graph.ok ? 0 : 1);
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
  const pass = await promptPassphrase("Enter passphrase to sign as human: ");
  const signer = process.env.USER || os.userInfo().username || "human";
  let record: SignatureRecord;
  try {
    record = signAstHash(
      target,
      result.astHash,
      signer,
      fs.readFileSync(privPath, "utf8"),
      fs.readFileSync(pubPath, "utf8"),
      pass
    );
  } catch {
    console.error("Error: Wrong passphrase or invalid private key.");
    process.exit(1);
  }
  const sigPath = getSigPath(baseDir, target);
  fs.mkdirSync(path.dirname(sigPath), { recursive: true });
  fs.writeFileSync(sigPath, JSON.stringify(record, null, 2));
  console.log(`Signed ${target} (stored in .typehuman/sigs/)`);
  process.exit(0);
}

if (command === "verify") {
  const sigPath = getSigPath(baseDir, target);
  if (!fs.existsSync(sigPath)) {
    console.error(`AI_UNVERIFIED: No human signature found for ${target}.`);
    process.exit(1);
  }
  const result = checkSource(resolved, source);
  if (!result.ok) {
    console.error("File has syntax/rule errors.");
    process.exit(1);
  }
  const trusted = loadTrustedFingerprints(baseDir);
  if (!trusted) {
    console.error("UNVERIFIED: No trusted keys found in .typehuman/trusted.json.");
    process.exit(1);
  }
  const record = JSON.parse(fs.readFileSync(sigPath, "utf8")) as SignatureRecord;
  const check = verifyAstSignature(record, result.astHash, trusted);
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
}

void main();
