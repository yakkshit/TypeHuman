#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { checkSource } from "./checker.js";
import { compileSource, compileThxComponent, compileToNextApiRoute, compileToTsxComponent, compileToTypeScriptModule } from "./compiler.js";
import { dec, Decimal } from "./decimal.js";
import { TH_MATH } from "./math.js";
import { CapabilityError, createSandboxedOs, loadProjectPermissions } from "./sandbox.js";
import { createBTree, createDbRuntime, createGraph, createJsonRuntime, createList, createNeedsRuntime, createPointer, createQueue, createRestClient, createTracer, createTree, createWatch, createWebAndMcpRuntime, ensures, formatTable, inspectWeights, memo, requires, runParallel, stop, time, whenMatch } from "./stdlib.js";
import { formatFriendlyRuntimeError, runRepl, startIdeServer } from "./studio.js";
import { extractProjectDeck, startPlayServer } from "./play.js";
import { buildAdapterBindings, listAdapters } from "./adapters.js";
import {
  createCanaryToken,
  inspectCanary,
  createMathChallenge,
  verifyMathChallenge
} from "@typehuman/honeypot";
import { buildKnowledgeGraph } from "./graph.js";
import {
  generateKeyPair,
  getDefaultKeyDir,
  SignatureRecord,
  signAstHash,
  verifyAstSignature
} from "./provenance.js";

function printHelp(): void {
  console.log(`TypeHuman (th) v0.6.11

Core (everyday use):
  th <file.th>                  Run a .th file
  th ide                        Launch local TypeHuman Studio IDE & Terminal runner
  th repl                       Start interactive Terminal playground
  th update                     Update to latest feature release (--security for patches only)
  th test <file.th>             Run built-in \`test "..." { ... }\` blocks
  th check <file.th>            Check syntax rules & complexity (--json)
  th build <file.th> --target=ts  Emit importable TypeScript for Next.js / Vite
  th debug <file.th>            Run with Time & Space (memory) trace
  th init                       Create a new th.json + main.th project
  th add <dir>                  Install a .th package into .typehuman/pkgs/ (zero postinstall)
  th pkgs                       List installed .typehuman/pkgs/ packages & capabilities
  th remove <pkg>               Remove a package from .typehuman/pkgs/
  th pkg init <name>            Scaffold a compliant .th package (th.json, index.th, test.th)
  th pkg check [dir]            Validate package manifest, TH001-TH023 rules, & provenance
  th skill init                 Install compact AI SKILL.md into .agents/skills/typehuman/
  th releases [version]         Show release notes, new features, & fixes (from CHANGELOG)

Safety & Discovery:
  th explain <file.th>          Plain-English safety & Knowledge Graph summary
  th doctor                     Check installed runtimes (Python, Rust, Go, Keys)
  th graph <file.th>            Print Knowledge Graph JSON
  th adapters                   List installed polyglot language plugins
  th keygen / sign / verify     Passphrase-encrypted Ed25519 human provenance
`);
}

const args = process.argv.slice(2);
const jsonFlag = args.includes("--json");
const targetFlag = args.find((a) => a.startsWith("--target="))?.split("=")[1] ?? "ts";
const outDirFlag = args.find((a) => a.startsWith("--out-dir="))?.split("=")[1];
const outFileFlag = args.find((a) => a.startsWith("--out-file="))?.split("=")[1];
const positional = args.filter((a, i) => (i === 0 && (a === "--version" || a === "-v" || a === "--help" || a === "-h" || a === "--update")) || !a.startsWith("-"));
let command = positional[0];
let target = positional[1];

// Support `th <file.th>` or `th <file.thx>` shorthand
if (command && /\.thx?$/.test(command) && !target) {
  target = command;
  command = "run";
}

if (command === "--version" || command === "-v" || command === "version") {
  console.log("TypeHuman (th) v0.6.11");
  process.exit(0);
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
if (command === "init") {
  const cwd = process.env.INIT_CWD || process.cwd();
  const thJsonPath = path.join(cwd, "th.json");
  const mainThPath = path.join(cwd, "main.th");
  if (!fs.existsSync(thJsonPath)) {
    fs.writeFileSync(
      thJsonPath,
      JSON.stringify(
        {
          name: path.basename(cwd),
          version: "0.1.0",
          main: "main.th",
          description: "TypeHuman (.th) project"
        },
        null,
        2
      ) + "\n"
    );
  }
  if (!fs.existsSync(mainThPath)) {
    fs.writeFileSync(
      mainThPath,
      `allow { fs: false, net: false, exec: false }\n\nfn greet(name: str) -> str {\n  return "Hello, " + name\n}\n\nprint(greet("TypeHuman"))\n`
    );
  }
  console.log("Initialized TypeHuman project (th.json + main.th). Run: th main.th");
  process.exit(0);
}

if (command === "add") {
  const cwd = process.env.INIT_CWD || process.cwd();
  if (!target) {
    console.error("Usage: th add <local-package-dir>");
    process.exit(1);
  }
  const srcDir = path.resolve(cwd, target);
  if (!fs.existsSync(srcDir) || !fs.statSync(srcDir).isDirectory()) {
    console.error(`Package directory not found: ${srcDir}`);
    process.exit(1);
  }
  const manifestPath = path.join(srcDir, "th.json");
  const meta = fs.existsSync(manifestPath)
    ? (JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
        name?: string;
        version?: string;
        main?: string;
        entry?: string;
        license?: string;
      })
    : {};
  const pkgName = meta.name ?? path.basename(srcDir);
  const pkgVersion = meta.version ?? "0.1.0";
  const entryRel = meta.main ?? meta.entry ?? "index.th";
  const entrySrc = path.join(srcDir, entryRel);
  if (!fs.existsSync(entrySrc)) {
    console.error(`Package entry not found: ${entrySrc}`);
    process.exit(1);
  }

  function extractFunctionHashes(src: string): Record<string, string> {
    const hashes: Record<string, string> = {};
    const fnRegex = /\bfn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)[^{]*\{/g;
    let m: RegExpExecArray | null;
    while ((m = fnRegex.exec(src)) !== null) {
      const fnName = m[1];
      let depth = 1;
      let idx = fnRegex.lastIndex;
      while (idx < src.length && depth > 0) {
        if (src[idx] === "{") depth++;
        else if (src[idx] === "}") depth--;
        idx++;
      }
      const body = src.slice(m.index, idx).replace(/\s+/g, " ").trim();
      hashes[fnName] = crypto.createHash("sha256").update(body).digest("hex").slice(0, 16);
    }
    return hashes;
  }

  const entryCode = fs.readFileSync(entrySrc, "utf8");
  const graph = buildKnowledgeGraph(entryRel, entryCode);
  const fnHashes = extractFunctionHashes(entryCode);
  const lockPath = path.join(cwd, ".typehuman", "th.lock.json");
  const lockData: {
    python?: Record<string, string>;
    packages?: Record<
      string,
      {
        version: string;
        entry: string;
        astHash: string;
        fnHashes?: Record<string, string>;
        license?: string;
        capabilities: unknown;
      }
    >;
  } = fs.existsSync(lockPath) ? JSON.parse(fs.readFileSync(lockPath, "utf8")) : {};
  lockData.packages = lockData.packages ?? {};

  // Play-Store-style uniqueness, path-traversal, and duplicate-function guards
  if (pkgName.includes("..") || !/^(@[a-z0-9-_]+\/)?[a-z0-9-_]+$/i.test(pkgName)) {
    console.error(`InvalidPackageId: "${pkgName}". Use lowercase letters, numbers, '-', '_' (or @scope/name).`);
    process.exit(1);
  }
  const forceFlag = args.includes("--force");
  const existing = lockData.packages[pkgName];
  if (existing && !forceFlag) {
    if (existing.version === pkgVersion && existing.astHash === graph.astHash) {
      console.log(`Already installed: ${pkgName}@${pkgVersion} (identical AST ${graph.astHash.slice(0, 12)}...).`);
      process.exit(0);
    }
    console.error(
      `PackageConflict: ${pkgName}@${existing.version} is already installed. Run \`th remove ${pkgName}\` or pass \`--force\` to upgrade to ${pkgVersion}.`
    );
    process.exit(1);
  }
  for (const [otherName, otherInfo] of Object.entries(lockData.packages)) {
    if (otherName !== pkgName && otherInfo.astHash === graph.astHash && !forceFlag) {
      console.error(
        `DuplicatePackageError: "${otherName}" already provides identical AST (${graph.astHash.slice(0, 12)}...). Duplicate clones are blocked.`
      );
      process.exit(1);
    }
    if (otherName !== pkgName && otherInfo.fnHashes && !forceFlag) {
      for (const [fnName, fnHash] of Object.entries(fnHashes)) {
        const dup = Object.entries(otherInfo.fnHashes).find(([, h]) => h === fnHash);
        if (dup) {
          console.error(
            `DuplicateFunctionError: \`${fnName}()\` in "${pkgName}" duplicates \`${dup[0]}()\` already provided by "${otherName}". Reuse "${otherName}" with \`use\` instead of duplicating functions.`
          );
          process.exit(1);
        }
      }
    }
  }

  const pkgJsonPath = path.join(srcDir, "package.json");
  const pkgJsonLicense = fs.existsSync(pkgJsonPath)
    ? (JSON.parse(fs.readFileSync(pkgJsonPath, "utf8")) as { license?: string }).license
    : undefined;
  const license = meta.license ?? pkgJsonLicense;
  if (!license) {
    console.warn(`Warning: "${pkgName}" has no open-source "license" field in th.json/package.json (e.g. MIT, Apache-2.0).`);
  }

  const destDir = path.join(cwd, ".typehuman", "pkgs", pkgName);
  fs.mkdirSync(destDir, { recursive: true });
  fs.cpSync(srcDir, destDir, { recursive: true });

  lockData.packages[pkgName] = {
    version: pkgVersion,
    entry: entryRel,
    astHash: graph.astHash,
    fnHashes,
    license: license ?? "UNSPECIFIED",
    capabilities: graph.capabilities
  };
  fs.writeFileSync(lockPath, JSON.stringify(lockData, null, 2) + "\n");

  console.log(`Installed ${pkgName}@${pkgVersion} -> .typehuman/pkgs/${pkgName} (zero postinstall scripts)`);
  console.log(`AST Hash: ${graph.astHash}`);
  console.log(`Capabilities: ${JSON.stringify(graph.capabilities)}`);
  process.exit(0);
}

if (command === "pkgs") {
  const cwd = process.env.INIT_CWD || process.cwd();
  const lockPath = path.join(cwd, ".typehuman", "th.lock.json");
  if (!fs.existsSync(lockPath)) {
    console.log("No .typehuman/pkgs/ packages installed yet. Use: th add <dir>");
    process.exit(0);
  }
  const lockData = JSON.parse(fs.readFileSync(lockPath, "utf8")) as {
    packages?: Record<string, { version: string; astHash: string; capabilities: unknown }>;
  };
  const pkgs = lockData.packages ?? {};
  if (jsonFlag) {
    console.log(JSON.stringify(pkgs, null, 2));
    process.exit(0);
  }
  const entries = Object.entries(pkgs);
  if (entries.length === 0) {
    console.log("No .typehuman/pkgs/ packages installed.");
  } else {
    for (const [name, info] of entries) {
      console.log(`${name}@${info.version} | ast=${info.astHash.slice(0, 12)}... | allow=${JSON.stringify(info.capabilities)}`);
    }
  }
  process.exit(0);
}

if (command === "remove") {
  const cwd = process.env.INIT_CWD || process.cwd();
  if (!target) {
    console.error("Usage: th remove <package-name>");
    process.exit(1);
  }
  const destDir = path.join(cwd, ".typehuman", "pkgs", target);
  if (fs.existsSync(destDir)) {
    fs.rmSync(destDir, { recursive: true, force: true });
  }
  const lockPath = path.join(cwd, ".typehuman", "th.lock.json");
  if (fs.existsSync(lockPath)) {
    const lockData = JSON.parse(fs.readFileSync(lockPath, "utf8")) as {
      packages?: Record<string, unknown>;
    };
    if (lockData.packages && target in lockData.packages) {
      delete lockData.packages[target];
      fs.writeFileSync(lockPath, JSON.stringify(lockData, null, 2) + "\n");
    }
  }
  console.log(`Removed ${target} from .typehuman/pkgs/`);
  process.exit(0);
}

if (command === "pkg") {
  const cwd = process.env.INIT_CWD || process.cwd();
  const sub = positional[1];
  const arg2 = positional[2];

  if (sub === "init") {
    const rawName = arg2;
    if (!rawName) {
      console.error("Usage: th pkg init <name>");
      process.exit(1);
    }
    if (rawName.includes("..") || !/^(@[a-z0-9-_]+\/)?[a-z0-9-_]+$/i.test(rawName)) {
      console.error(`InvalidPackageId: "${rawName}". Use lowercase letters, numbers, '-', '_' (or @scope/name).`);
      process.exit(1);
    }
    const folderName = rawName.startsWith("@") ? rawName.split("/")[1] : rawName;
    const pkgDir = path.resolve(cwd, folderName);
    fs.mkdirSync(pkgDir, { recursive: true });
    const manifestPath = path.join(pkgDir, "th.json");
    const indexPath = path.join(pkgDir, "index.th");
    const testPath = path.join(pkgDir, "test.th");

    if (!fs.existsSync(manifestPath)) {
      fs.writeFileSync(
        manifestPath,
        JSON.stringify(
          {
            name: rawName,
            version: "0.1.0",
            main: "index.th",
            license: "MIT",
            description: "TypeHuman (.th) package"
          },
          null,
          2
        ) + "\n"
      );
    }
    if (!fs.existsSync(indexPath)) {
      fs.writeFileSync(
        indexPath,
        [
          "allow { fs: false, net: false, exec: false }",
          "",
          "fn addExact(a: string, b: string) -> string {",
          '  requires(a != none && b != none, "Inputs are required")',
          "  return dec(a).add(b)",
          "}",
          ""
        ].join("\n")
      );
    }
    if (!fs.existsSync(testPath)) {
      fs.writeFileSync(
        testPath,
        [
          'use pkg from "./index.th"',
          "",
          'test "addExact computes base-10 sum" {',
          '  assert(pkg.addExact("0.1", "0.2") == "0.3", "Expected exact 0.3")',
          "}",
          ""
        ].join("\n")
      );
    }
    console.log(`Scaffolded .th package "${rawName}" in ${path.relative(cwd, pkgDir) || "."}/`);
    console.log(`Next: cd ${folderName} && th test test.th && th pkg check .`);
    process.exit(0);
  }

  if (sub === "check") {
    const pkgDir = path.resolve(cwd, arg2 ?? ".");
    const manifestPath = path.join(pkgDir, "th.json");
    if (!fs.existsSync(manifestPath)) {
      console.error(`Missing th.json in ${pkgDir}. Run \`th pkg init <name>\` first.`);
      process.exit(1);
    }
    const meta = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      name?: string;
      version?: string;
      main?: string;
      entry?: string;
      license?: string;
    };
    const pkgName = meta.name ?? path.basename(pkgDir);
    const pkgVersion = meta.version ?? "0.1.0";
    if (pkgName.includes("..") || !/^(@[a-z0-9-_]+\/)?[a-z0-9-_]+$/i.test(pkgName)) {
      console.error(`InvalidPackageId: "${pkgName}". Use lowercase letters, numbers, '-', '_' (or @scope/name).`);
      process.exit(1);
    }
    if (!meta.license) {
      console.warn(`Warning: "${pkgName}" has no open-source "license" in th.json (e.g. MIT, Apache-2.0).`);
    }
    const entryRel = meta.main ?? meta.entry ?? "index.th";
    const entryPath = path.join(pkgDir, entryRel);
    if (!fs.existsSync(entryPath)) {
      console.error(`Package entry not found: ${entryPath}`);
      process.exit(1);
    }
    const entryCode = fs.readFileSync(entryPath, "utf8");
    const check = checkSource(entryCode, entryRel);
    if (!check.ok) {
      for (const err of check.diagnostics) {
        console.error(`${err.code} (line ${err.line}): ${err.message}`);
      }
      process.exit(1);
    }
    const graph = buildKnowledgeGraph(entryRel, entryCode);
    const sigExists = fs.existsSync(`${entryPath}.sig.json`);
    console.log(`Package: ${pkgName}@${pkgVersion} (${meta.license ?? "unlicensed"})`);
    console.log(`Entry: ${entryRel} | AST Hash: ${graph.astHash.slice(0, 12)}...`);
    console.log(`Capabilities: ${JSON.stringify(graph.capabilities)}`);
    console.log(`Provenance: ${sigExists ? "HUMAN_SIGNED" : `UNVERIFIED_DRAFT (run: th sign ${entryRel})`}`);
    console.log("Package check passed.");
    process.exit(0);
  }

  console.error("Usage: th pkg init <name> | th pkg check [dir]");
  process.exit(1);
}

if (command === "releases" || command === "changelog") {
  const cliDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.env.INIT_CWD || process.cwd(), "CHANGELOG.md"),
    path.resolve(cliDir, "../CHANGELOG.md"),
    path.resolve(cliDir, "../../CHANGELOG.md"),
    path.resolve(cliDir, "../../../CHANGELOG.md")
  ];
  const changelogPath = candidates.find((p) => fs.existsSync(p));
  if (!changelogPath) {
    console.log("Release notes: https://github.com/yakkshit/TypeHuman/releases");
    process.exit(0);
  }
  const raw = fs.readFileSync(changelogPath, "utf8");
  const verFilter = target ? (target.startsWith("v") ? target : `v${target}`) : null;
  if (verFilter) {
    const lines = raw.split(/\r?\n/);
    const startIdx = lines.findIndex((l) => l.startsWith(`## [${verFilter}]`));
    if (startIdx === -1) {
      console.error(`No changelog entry found for ${verFilter}. See: https://github.com/yakkshit/TypeHuman/releases`);
      process.exit(1);
    }
    let endIdx = lines.length;
    for (let i = startIdx + 1; i < lines.length; i++) {
      if (lines[i].startsWith("## [")) {
        endIdx = i;
        break;
      }
    }
    console.log(lines.slice(startIdx, endIdx).join("\n").trim());
  } else {
    console.log(raw.trim());
    console.log("\nAll GitHub Releases: https://github.com/yakkshit/TypeHuman/releases");
  }
  process.exit(0);
}

if (command === "skill") {
  const cwd = process.env.INIT_CWD || process.cwd();
  const sub = target ?? "init";
  if (sub !== "init") {
    console.error("Usage: th skill init");
    process.exit(1);
  }
  const cliDir = path.dirname(fileURLToPath(import.meta.url));
  const bundledSkill = path.resolve(cliDir, "../skills/typehuman/SKILL.md");
  const fallbackSkill = path.resolve(cliDir, "../../skills/typehuman/SKILL.md");
  const skillSrc = fs.existsSync(bundledSkill) ? bundledSkill : fallbackSkill;
  if (!fs.existsSync(skillSrc)) {
    console.error("Bundled SKILL.md not found.");
    process.exit(1);
  }
  const destDir = path.join(cwd, ".agents", "skills", "typehuman");
  fs.mkdirSync(destDir, { recursive: true });
  const destFile = path.join(destDir, "SKILL.md");
  fs.copyFileSync(skillSrc, destFile);
  console.log(`Installed compact AI skill -> ${path.relative(cwd, destFile)} (${fs.statSync(destFile).size} bytes)`);
  process.exit(0);
}

if (command === "repl") {
  runRepl("0.6.11");
  return;
}

if (command === "edit") {
  if (!target) {
    console.error("Usage: th edit <file.th>");
    process.exit(1);
  }
  const editPath = path.resolve(process.cwd(), target);
  if (!fs.existsSync(editPath)) {
    fs.mkdirSync(path.dirname(editPath), { recursive: true });
    fs.writeFileSync(
      editPath,
      `allow { fs: false, net: false, exec: false }\n\nprint("Hello from ${path.basename(target)}")\n`,
      "utf8"
    );
    console.log(`Created ${target}`);
  }
  const editorEnv = (process.env.VISUAL || process.env.EDITOR || "").trim();
  const candidates = editorEnv
    ? editorEnv.split(/\s+/)
    : process.platform === "win32"
      ? ["notepad"]
      : ["nano", "vi"];
  let launched = false;
  if (editorEnv) {
    const [cmd, ...edArgs] = candidates;
    const res = spawnSync(cmd, [...edArgs, editPath], { stdio: "inherit" });
    launched = !res.error;
  } else {
    for (const cmd of candidates) {
      const res = spawnSync(cmd, [editPath], { stdio: "inherit" });
      if (!res.error) {
        launched = true;
        break;
      }
    }
  }
  if (!launched) {
    console.error("No terminal editor found. Set $EDITOR (e.g. export EDITOR=nano) or use `th studio`.");
    process.exit(1);
  }
  const editedSource = fs.readFileSync(editPath, "utf8");
  const check = checkSource(editPath, editedSource);
  if (!check.ok) {
    console.error(`Check failed for ${target}:`);
    for (const d of check.diagnostics) {
      console.error(`  ${target}:${d.line}:${d.column} — ${d.message}`);
    }
    process.exit(1);
  }
  console.log(`OK ${target} (AST ${check.astHash.slice(0, 12)}) — run: th ${target}`);
  process.exit(0);
}

if (command === "fmt") {
  const checkOnly = args.includes("--check");
  const fmtTarget = args.slice(1).find((a) => !a.startsWith("-"));
  if (!fmtTarget) {
    console.error("Usage: th fmt [--check] <file.th>");
    process.exit(1);
  }
  const fmtPath = path.resolve(process.cwd(), fmtTarget);
  if (!fs.existsSync(fmtPath)) {
    console.error(`Error: File not found: ${fmtPath}`);
    process.exit(1);
  }
  const raw = fs.readFileSync(fmtPath, "utf8");
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const outLines: string[] = [];
  let indent = 0;
  let blankStreak = 0;
  let inBacktick = false;

  for (const rawLine of lines) {
    if (inBacktick) {
      outLines.push(rawLine);
      const backticks = (rawLine.match(/(?<!\\)`/g) ?? []).length;
      if (backticks % 2 === 1) inBacktick = false;
      continue;
    }
    const trimmed = rawLine.trim();
    if (!trimmed) {
      blankStreak++;
      if (blankStreak <= 1 && outLines.length > 0) outLines.push("");
      continue;
    }
    blankStreak = 0;
    const startsClosing = trimmed.startsWith("}") || trimmed.startsWith("]");
    const curIndent = Math.max(0, indent - (startsClosing ? 1 : 0));
    outLines.push(`${"  ".repeat(curIndent)}${trimmed}`);

    const backticks = (trimmed.match(/(?<!\\)`/g) ?? []).length;
    if (backticks % 2 === 1) {
      inBacktick = true;
    } else if (!trimmed.startsWith("//")) {
      const stripped = trimmed.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*$/g, "");
      const opens = (stripped.match(/[{[]/g) ?? []).length;
      const closes = (stripped.match(/[}\]]/g) ?? []).length;
      indent = Math.max(0, indent + opens - closes);
    }
  }
  while (outLines.length > 0 && outLines[outLines.length - 1] === "") outLines.pop();
  const formatted = `${outLines.join("\n")}\n`;
  if (checkOnly) {
    if (formatted !== raw) {
      console.error(`Needs formatting: ${fmtTarget} (run \`th fmt ${fmtTarget}\`)`);
      process.exit(1);
    }
    console.log(`Formatted OK: ${fmtTarget}`);
    process.exit(0);
  }
  fs.writeFileSync(fmtPath, formatted, "utf8");
  console.log(`Formatted ${fmtTarget}`);
  process.exit(0);
}

if (command === "ide" || command === "playground" || command === "studio") {
  const port = Number(target) || 4321;
  startIdeServer(port);
  return;
}

if (command === "play") {
  const candidate =
    target && !target.startsWith("--")
      ? target
      : fs.existsSync("main.th")
        ? "main.th"
        : fs.existsSync("examples/hello.th")
          ? "examples/hello.th"
          : "arcade.th";
  const resolvedPlay = path.resolve(process.cwd(), candidate);
  const playSource = fs.existsSync(resolvedPlay)
    ? fs.readFileSync(resolvedPlay, "utf8")
    : `allow { fs: false, net: false, exec: false }\n\nfn solve(x: float) -> float {\n  return π * x * x\n}\nprint(solve(3))\n`;
  if (args.includes("--json")) {
    console.log(JSON.stringify(extractProjectDeck(candidate, playSource), null, 2));
    process.exit(0);
  }
  const port = Number(args.find((a) => /^\d+$/.test(a))) || 4322;
  startPlayServer(candidate, playSource, port);
  return;
}

async function playMascotAnimation(frames: string[], finalLine: string): Promise<void> {
  if (!process.stdout.isTTY) {
    console.log(finalLine);
    return;
  }
  for (const frame of frames) {
    process.stdout.write(`\r${frame}   `);
    await new Promise((r) => setTimeout(r, 75));
  }
  process.stdout.write(`\r${finalLine}\n`);
}

if (command === "update" || command === "--update" || command === "upgrade") {
  const CURRENT_VERSION = "0.6.11";
  const securityOnly =
    args.includes("--security") || target === "security" || args.includes("--patch");
  const dryRun = args.includes("--dry-run");

  const compareSemver = (a: string, b: string): number => {
    const pa = a.split(".").map((n) => Number(n) || 0);
    const pb = b.split(".").map((n) => Number(n) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
    }
    return 0;
  };

  try {
    await playMascotAnimation(
      [
        "🐹 ⠋ Checking TypeHuman registry...",
        "🐹 ⠙ Checking TypeHuman registry...",
        "🐹 ⠹ Checking TypeHuman registry...",
        "🐹 ⠸ Checking TypeHuman registry..."
      ],
      "🐹 Checked TypeHuman npm registry."
    );
    const res = await fetch("https://registry.npmjs.org/typehuman");
    if (!res.ok) throw new Error(`Registry returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      "dist-tags"?: { latest?: string };
      versions?: Record<string, unknown>;
    };
    const allVersions = Object.keys(data.versions ?? {}).filter((v) => /^\d+\.\d+\.\d+$/.test(v));
    const [maj, min] = CURRENT_VERSION.split(".");
    const prefix = `${maj}.${min}.`;

    const targetVersion = securityOnly
      ? allVersions
          .filter((v) => v.startsWith(prefix))
          .sort(compareSemver)
          .pop() ?? CURRENT_VERSION
      : data["dist-tags"]?.latest ??
        allVersions.sort(compareSemver).pop() ??
        CURRENT_VERSION;

    const modeLabel = securityOnly ? "security patch" : "feature release";
    console.log(`Current: v${CURRENT_VERSION}`);
    console.log(`Latest (${modeLabel}): v${targetVersion}`);

    if (compareSemver(targetVersion, CURRENT_VERSION) <= 0) {
      console.log(`✓ TypeHuman is already up to date (${modeLabel}).`);
      process.exit(0);
    }

    const pkgSpec = `typehuman@${targetVersion}`;
    if (dryRun) {
      console.log(`Dry run — would run: npm install -g ${pkgSpec}`);
      process.exit(0);
    }

    console.log(`Updating via npm install -g ${pkgSpec}...`);
    execFileSync("npm", ["install", "-g", pkgSpec], { stdio: "inherit" });
    const exeBase = path.basename(process.execPath).toLowerCase();
    const isStandaloneBinary = exeBase !== "node" && exeBase !== "bun" && !exeBase.startsWith("node.");
    if (isStandaloneBinary) {
      console.log(`\n⚠️ Note: You ran the standalone binary at ${process.execPath} (v${CURRENT_VERSION}).`);
      console.log(`npm updated the global CLI to v${targetVersion}, but your shell is still invoking ${process.execPath}.`);
      console.log(`To switch to the updated npm CLI, remove the old standalone binary:`);
      console.log(`  sudo rm -f /usr/local/bin/th /usr/local/bin/typehuman && rehash && th --version`);
    } else {
      console.log(`✓ Updated TypeHuman to v${targetVersion}. Run \`rehash && th --version\` (zsh) to verify.`);
    }
    process.exit(0);
  } catch (err) {
    console.error(`Update check failed: ${err instanceof Error ? err.message : String(err)}`);
    console.error(
      `Manual update: npm install -g typehuman@latest  (or pip install --upgrade typehuman)`
    );
    process.exit(1);
  }
}

if (command === "doctor") {
  const probe = (bin: string, binArgs: string[]): string | null => {
    try {
      return execFileSync(bin, binArgs, { encoding: "utf8" }).trim().split("\n")[0];
    } catch {
      return null;
    }
  };
  const whichBin = (name: string): string | null =>
    probe(os.platform() === "win32" ? "where" : "which", [name]);
  const hasVsCodeExt = (bin: string): boolean => {
    try {
      const out = execFileSync(bin, ["--list-extensions"], { encoding: "utf8" });
      return out.toLowerCase().includes("vscode-typehuman");
    } catch {
      return false;
    }
  };
  const keyExists = fs.existsSync(path.join(getDefaultKeyDir(), "default.pub.pem"));
  const thBin = whichBin("th");
  const typehumanBin = whichBin("typehuman");
  const hasMacApp = os.platform() === "darwin" && fs.existsSync("/Applications/TypeHuman.app");
  console.log("TypeHuman Doctor (v0.6.11):");
  console.log(`  ✓ Node/Runtime:  ${process.version}`);
  console.log(`  ${thBin ? "✓" : "○"} th CLI:        ${thBin ?? "not on PATH (using local/npx)"}`);
  console.log(`  ${typehumanBin ? "✓" : "○"} typehuman CLI: ${typehumanBin ?? "not on PATH"}`);
  if (os.platform() === "darwin") {
    console.log(`  ${hasMacApp ? "✓" : "○"} TypeHuman.app: ${hasMacApp ? "/Applications/TypeHuman.app" : "not installed (use .dmg)"}`);
  }
  console.log(`  ${hasVsCodeExt("code") ? "✓" : "○"} VS Code ext:   ${hasVsCodeExt("code") ? "installed" : "not installed"}`);
  console.log(`  ${probe("python3", ["--version"]) ? "✓" : "✗"} Python (py.run): ${probe("python3", ["--version"]) ?? "not found"}`);
  console.log(`  ${probe("rustc", ["--version"]) ? "✓" : "✗"} Rust (rust.run): ${probe("rustc", ["--version"]) ?? "not found"}`);
  console.log(`  ${probe("go", ["version"]) ? "✓" : "✗"} Go (go.run):     ${probe("go", ["version"]) ?? "not found"}`);
  console.log(`  ${probe("php", ["--version"]) ? "✓" : "✗"} PHP (php.run):   ${probe("php", ["--version"]) ?? "not found"}`);
  console.log(`  ${probe("Rscript", ["--version"]) ? "✓" : "✗"} R (r.run):       ${probe("Rscript", ["--version"]) ?? "not found"}`);
  console.log(`  ${keyExists ? "✓" : "○"} Human Key:     ${keyExists ? "configured in ~/.typehuman/keys" : "not created yet (run `th keygen`)"}`);
  process.exit(0);
}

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

function collectSmartTips(fileName: string, sourceText: string): string[] {
  const tips: string[] = [];
  try {
    const kg = buildKnowledgeGraph(fileName, sourceText);
    for (const node of kg.nodes) {
      if (node.kind === "function" && node.meta?.estimatedTime) {
        const t = String(node.meta.estimatedTime);
        if (/O\(n\^[2-9]/.test(t)) {
          tips.push(
            `🐿️💩 Squirrel alert! fn ${node.label}() looks like ${t} — consider optimizing or offloading heavy loops to rust.run() / c.run().`
          );
        }
      }
    }
  } catch {
    // Best-effort tips
  }
  if (/py\.run\s*\([^)]*(?:\bsum\s*\(|math\.sqrt\s*\(|np\.dot\s*\()/s.test(sourceText)) {
    tips.push(
      `💡 Tip: .th already has native ∑(), √(), dot(), and matrix.mul() built in — use them directly to skip Python subprocess overhead!`
    );
  }
  return tips;
}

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
    console.error(
      `\nNeed help or hit a compiler bug? Discuss or open an issue: https://github.com/yakkshit/TypeHuman/discussions`
    );
    process.exit(1);
  }
  console.log(`OK ${target}`);
  console.log(`Capabilities: ${JSON.stringify(result.capabilities)}`);
  console.log(`AST Hash (sha256): ${result.astHash}`);
  console.log(`Functions: ${result.functions.join(", ") || "(none)"}`);
  for (const tip of collectSmartTips(target, source)) {
    if (tip.startsWith("🐿️")) {
      await playMascotAnimation(
        ["🐿️    ·", " 🐿️   ·", "  🐿️  ·", "   🐿️💨"],
        tip
      );
    } else {
      console.log(tip);
    }
  }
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
  const adapterBindings = buildAdapterBindings(
    effectiveCaps,
    baseDir,
    isDebug
      ? (name, ms) => console.log(`[th debug] ${name}.run completed in ${ms.toFixed(2)}ms`)
      : undefined
  );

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
    input: (promptText = "") => {
      if (promptText) process.stdout.write(String(promptText));
      const buf = Buffer.alloc(1);
      let line = "";
      while (true) {
        let bytesRead = 0;
        try {
          bytesRead = fs.readSync(0, buf, 0, 1, null);
        } catch {
          break;
        }
        if (bytesRead === 0) break;
        const ch = buf.toString("utf8");
        if (ch === "\n") break;
        if (ch !== "\r") line += ch;
      }
      return line;
    },
    assert: (cond: unknown, message = "Assertion failed") => {
      if (!cond) throw new Error(message);
    },
    requires,
    ensures,
    needs: createNeedsRuntime(effectiveCaps),
    table: (rows: unknown[], opts?: Record<string, unknown>) =>
      formatTable(rows, opts, (line) => {
        logs.push(line);
        console.log(line);
      }),
    trace: createTracer(isDebug, 15, (line) => {
      logs.push(line);
      console.log(line);
    }),
    memo,
    stop,
    time: <T>(label: string, fn: () => T) =>
      time(label, fn, (line) => {
        logs.push(line);
        console.log(line);
      }),
    __th_is_test: isTest,
    __th_test: (name: string, fn: () => void) => {
      if (isTest) recordedTests.push({ name, fn });
    },
    ...TH_MATH,
    dec,
    Decimal,
    os: createSandboxedOs(effectiveCaps, baseDir),
    rest: createRestClient(effectiveCaps),
    json: createJsonRuntime(),
    Queue: createQueue,
    List: createList,
    Tree: createTree,
    BTree: createBTree,
    Graph: createGraph,
    watch: createWatch,
    parallel: runParallel,
    inspectWeights,
    __th_ptr: createPointer,
    when: whenMatch,
    db: createDbRuntime(),
    ...createWebAndMcpRuntime(effectiveCaps),
    trap: {
      canary: createCanaryToken,
      inspect: inspectCanary,
      challenge: createMathChallenge,
      verify: verifyMathChallenge
    },
    ...adapterBindings
  };
  try {
    const startMem = process.memoryUsage().heapUsed;
    const startTime = performance.now();
    const hardenedCtx = vm.createContext(runtimeGlobals, {
      codeGeneration: { strings: false, wasm: false }
    });
    vm.runInContext(compiled.jsCode, hardenedCtx, {
      filename: resolved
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
    const hasPrelude = compiled.jsCode.startsWith("const __th_add=");
    const friendly = formatFriendlyRuntimeError(source, target, e, hasPrelude ? 3 : 0);
    if (jsonFlag) {
      console.log(JSON.stringify({ ok: false, file: target, error: friendly }));
    } else {
      console.error(`[th runtime error] ${friendly}`);
      if (isDebug && e.stack) {
        console.error(e.stack);
      }
    }
    process.exit(1);
  }
  process.exit(0);
}

if (command === "build") {
  if (
    targetFlag !== "ts" &&
    targetFlag !== "tsx" &&
    targetFlag !== "react" &&
    targetFlag !== "nextjs-api"
  ) {
    console.error(
      `Unsupported build target "${targetFlag}". Supported: --target=ts, --target=tsx, --target=react, --target=nextjs-api`
    );
    process.exit(1);
  }
  const isThx = resolved.endsWith(".thx");
  const compiled = isThx
    ? compileThxComponent(resolved, source)
    : targetFlag === "nextjs-api"
      ? compileToNextApiRoute(resolved, source)
      : targetFlag === "tsx" || targetFlag === "react"
        ? compileToTsxComponent(resolved, source)
        : compileToTypeScriptModule(resolved, source);
  if (!compiled.check.ok) {
    for (const d of compiled.check.diagnostics) {
      console.error(`${target}:${d.line}:${d.column} [${d.code}] ${d.message}`);
    }
    process.exit(1);
  }
  const ext = isThx
    ? ".tsx"
    : targetFlag === "nextjs-api"
      ? "route.ts"
      : targetFlag === "tsx" || targetFlag === "react"
        ? ".th.tsx"
        : ".th.ts";
  const outFileName =
    targetFlag === "nextjs-api" && !isThx
      ? "route.ts"
      : path.basename(resolved).replace(/\.thx?$/, ext);
  const outPath = outFileFlag
    ? path.resolve(baseDir, outFileFlag)
    : outDirFlag
      ? path.resolve(baseDir, outDirFlag, outFileName)
      : path.join(path.dirname(resolved), outFileName);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, compiled.tsCode, "utf8");
  console.log(`Built ${target} -> ${path.relative(baseDir, outPath)}`);
  process.exit(0);
}

if (command === "explain") {
  const graph = buildKnowledgeGraph(target, source);
  const fns = graph.nodes.filter((n) => n.kind === "function");
  const bridges = graph.nodes.filter((n) => n.kind === "bridge");
  const sigPath = getSigPath(baseDir, target);
  let provenance = "AI_UNVERIFIED (no human signature)";
  if (fs.existsSync(sigPath)) {
    const trusted = loadTrustedFingerprints(baseDir);
    const rec = JSON.parse(fs.readFileSync(sigPath, "utf8")) as SignatureRecord;
    const v = verifyAstSignature(rec, graph.astHash, trusted ?? undefined);
    provenance = v.valid ? v.reason : `UNVERIFIED (${v.reason})`;
  }
  console.log(`File:       ${target}`);
  console.log(`Status:     ${graph.ok ? "VALID" : "HAS ERRORS"}`);
  console.log(`Provenance: ${provenance}`);
  console.log(`Sandbox:    fs=${JSON.stringify(graph.capabilities.fs)}, net=${graph.capabilities.net}, exec=${graph.capabilities.exec}`);
  console.log(`Functions:  ${fns.map((f) => `${f.label} [${f.meta?.estimatedTime}, space ${f.meta?.estimatedSpace}]`).join(", ") || "(none)"}`);
  console.log(`Bridges:    ${bridges.map((b) => b.label).join(", ") || "(none)"}`);
  if (args.includes("--ai-trace")) {
    const bridgeTargets = Array.from(new Set(bridges.map((b) => String(b.meta?.target || b.label))));
    console.log(`\n--- AI Approach Fingerprint (Human-Auditable) ---`);
    console.log(`1. Why built:   ${fns.length ? `Implements ${fns.map((f) => f.label).join(", ")}` : "Scripted .th orchestration"}`);
    console.log(`2. Polyglot:    ${bridgeTargets.length ? bridgeTargets.join(", ") : "Pure .th runtime"}`);
    console.log(`3. Guarantees:  Sandbox(fs=${JSON.stringify(graph.capabilities.fs)}, net=${graph.capabilities.net}, exec=${graph.capabilities.exec}) | AST=${graph.astHash.slice(0, 12)} | Signer=${provenance}`);
  }
  process.exit(graph.ok ? 0 : 1);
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
