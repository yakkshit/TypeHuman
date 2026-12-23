import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface AdapterContext {
  cacheRoot: string;
}

export interface LanguageAdapter {
  name: string;
  description: string;
  run(code: string, input: unknown, ctx: AdapterContext): unknown;
}

function wrapSpawnError(runtimeName: string, installHint: string, err: unknown): never {
  const e = err as NodeJS.ErrnoException;
  if (e && e.code === "ENOENT") {
    throw new Error(`${runtimeName} is not installed or not on PATH. ${installHint}`);
  }
  throw err;
}

function pruneCacheDir(cacheDir: string, maxFiles = 50): void {
  try {
    const entries = fs
      .readdirSync(cacheDir)
      .map((name) => {
        const full = path.join(cacheDir, name);
        return { full, mtime: fs.statSync(full).mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime);

    for (const old of entries.slice(maxFiles)) {
      fs.rmSync(old.full, { force: true });
    }
  } catch {
    // Best-effort cache pruning
  }
}

export function getProjectPythonBin(cacheRoot: string): string {
  const venvPy = path.join(cacheRoot, ".typehuman", "venv", "bin", "python3");
  const venvWin = path.join(cacheRoot, ".typehuman", "venv", "Scripts", "python.exe");
  if (fs.existsSync(venvPy)) return venvPy;
  if (fs.existsSync(venvWin)) return venvWin;
  return "python3";
}

export function requirePythonPackages(
  pkgs: string | string[],
  cacheRoot: string
): { venv: string; packages: string[]; lockFile: string } {
  const list = (Array.isArray(pkgs) ? pkgs : [pkgs]).map((p) => p.trim()).filter(Boolean);
  const thDir = path.join(cacheRoot, ".typehuman");
  const venvDir = path.join(thDir, "venv");
  const lockPath = path.join(thDir, "th.lock.json");
  fs.mkdirSync(thDir, { recursive: true });

  if (!fs.existsSync(venvDir)) {
    execFileSync("python3", ["-m", "venv", venvDir], { stdio: "inherit" });
  }
  const pyBin = getProjectPythonBin(cacheRoot);

  const existingLock: { python?: Record<string, string> } = fs.existsSync(lockPath)
    ? JSON.parse(fs.readFileSync(lockPath, "utf8"))
    : {};
  const locked = existingLock.python ?? {};
  const missing = list.filter((spec) => {
    const pkgName = spec.split(/[<>=!~[]/)[0].trim();
    return !locked[pkgName];
  });

  if (missing.length > 0) {
    execFileSync(pyBin, ["-m", "pip", "install", "--quiet", ...missing], {
      stdio: "inherit"
    });
    const freeze = execFileSync(pyBin, ["-m", "pip", "freeze"], { encoding: "utf8" });
    for (const line of freeze.split("\n")) {
      const [name, ver] = line.trim().split("==");
      if (name && ver) locked[name] = ver;
    }
    fs.writeFileSync(
      lockPath,
      JSON.stringify({ ...existingLock, python: locked }, null, 2),
      "utf8"
    );
  }

  return { venv: venvDir, packages: list, lockFile: lockPath };
}

/**
 * Polyglot Python adapter: executes Python code with structured JSON input
 * and returns parsed JSON output (automatically uses .typehuman/venv if present).
 */
export function runPython(code: string, input: unknown = {}, cacheRoot = process.cwd()): unknown {
  const outPath = path.join(os.tmpdir(), `th-py-${crypto.randomUUID()}.json`);
  const wrapper = `
import json, os
_input = json.loads(os.environ.get("TH_PY_INPUT", "{}"))
def _th_user(data):
${code
  .split("\n")
  .map((line) => `    ${line}`)
  .join("\n")}
_out = _th_user(_input)
with open(os.environ["TH_PY_OUT"], "w", encoding="utf-8") as _f:
    json.dump(_out, _f)
`;
  try {
    const pyBin = getProjectPythonBin(cacheRoot);
    execFileSync(pyBin, ["-c", wrapper], {
      stdio: "inherit",
      env: {
        ...process.env,
        TH_PY_INPUT: JSON.stringify(input ?? {}),
        TH_PY_OUT: outPath
      }
    });
    const raw = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8").trim() : "";
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    wrapSpawnError("Python 3 (python3)", "Install Python 3 to use `py.run()`.", err);
  } finally {
    try {
      fs.unlinkSync(outPath);
    } catch {
      // ignore cleanup error
    }
  }
}

/**
 * Directly invokes a Python library or local module function, e.g.
 * `py.call("math.factorial", 5)` or `py.import("math").factorial(5)`.
 */
export function callPythonFunction(
  target: string,
  args: unknown[],
  cacheRoot: string
): unknown {
  const parts = target.split(".");
  if (parts.length < 2) {
    throw new Error(`py.call() expects "module.function", got "${target}"`);
  }
  const fnName = parts.pop()!;
  const modName = parts.join(".");
  const code = `
import importlib, sys, os
if os.getcwd() not in sys.path:
    sys.path.insert(0, os.getcwd())
_mod = importlib.import_module(${JSON.stringify(modName)})
_fn = getattr(_mod, ${JSON.stringify(fnName)})
_args = data if isinstance(data, list) else []
return _fn(*_args)
`;
  return runPython(code, args, cacheRoot);
}

export function importPythonModule(moduleName: string, cacheRoot: string) {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop !== "string") return undefined;
        if (prop === "call") {
          return (fnName: string, ...args: unknown[]) =>
            callPythonFunction(`${moduleName}.${fnName}`, args, cacheRoot);
        }
        return (...args: unknown[]) =>
          callPythonFunction(`${moduleName}.${prop}`, args, cacheRoot);
      }
    }
  );
}

/**
 * Polyglot Rust adapter: compiles a native Rust snippet (cached by SHA-256)
 * using `rustc` and executes it natively.
 */
export function runRust(rustMainBody: string, cacheRoot: string): string {
  const hash = crypto.createHash("sha256").update(rustMainBody).digest("hex");
  const cacheDir = path.join(cacheRoot, ".th-cache", "rust");
  fs.mkdirSync(cacheDir, { recursive: true });

  const srcPath = path.join(cacheDir, `${hash}.rs`);
  const binPath = path.join(cacheDir, hash);

  try {
    if (!fs.existsSync(binPath)) {
      pruneCacheDir(cacheDir);
      const fullSrc = /\bfn\s+main\s*\(/.test(rustMainBody)
        ? rustMainBody
        : `fn main() {\n${rustMainBody}\n}\n`;
      fs.writeFileSync(srcPath, fullSrc, "utf8");
      execFileSync("rustc", ["-O", srcPath, "-o", binPath], {
        encoding: "utf8"
      });
    }
    return execFileSync(binPath, [], { encoding: "utf8" }).trim();
  } catch (err) {
    wrapSpawnError("Rust compiler (rustc)", "Install Rust via https://rustup.rs to use `rust.run()`.", err);
  }
}

/**
 * Polyglot Go adapter: compiles & caches a Go snippet (cached by SHA-256)
 * and executes it natively with optional JSON stdin.
 */
export function runGo(
  goMainBody: string,
  input: unknown = {},
  cacheRoot: string
): string {
  const hash = crypto.createHash("sha256").update(goMainBody).digest("hex");
  const cacheDir = path.join(cacheRoot, ".th-cache", "go");
  fs.mkdirSync(cacheDir, { recursive: true });

  const srcPath = path.join(cacheDir, `${hash}.go`);
  const binPath = path.join(cacheDir, hash);

  try {
    if (!fs.existsSync(binPath)) {
      pruneCacheDir(cacheDir);
      const fullSrc = /^\s*package\s+main\b/m.test(goMainBody)
        ? goMainBody
        : `package main

import (
	"fmt"
)

func main() {
${goMainBody}
	_ = fmt.Sprint
}
`;
      fs.writeFileSync(srcPath, fullSrc, "utf8");
      execFileSync("go", ["build", "-o", binPath, srcPath], {
        encoding: "utf8"
      });
    }
    return execFileSync(binPath, [], {
      input: JSON.stringify(input),
      encoding: "utf8"
    }).trim();
  } catch (err) {
    wrapSpawnError("Go compiler (go)", "Install Go from https://go.dev to use `go.run()`.", err);
  }
}

/**
 * Polyglot PHP adapter: executes PHP code with JSON input via `php -r`.
 */
export function runPhp(phpBody: string, input: unknown = {}): unknown {
  const wrapper = `
$data = json_decode(stream_get_contents(STDIN) ?: "{}", true);
$fn = function($data) {
${phpBody}
};
echo json_encode($fn($data));
`;
  try {
    const stdout = execFileSync("php", ["-r", wrapper], {
      input: JSON.stringify(input),
      encoding: "utf8"
    });
    const trimmed = stdout.trim();
    return trimmed ? JSON.parse(trimmed) : null;
  } catch (err) {
    wrapSpawnError("PHP (php)", "Install PHP 8+ to use `php.run()`.", err);
  }
}

/**
 * Polyglot R adapter: executes an R snippet via `Rscript` and returns JSON output.
 */
export function runR(code: string, input: unknown = {}): unknown {
  const escapedInput = JSON.stringify(input ?? {});
  const script = [
    `data <- ${JSON.stringify(escapedInput)}`,
    `res <- eval(parse(text = ${JSON.stringify(code)}))`,
    `if (requireNamespace("jsonlite", quietly = TRUE)) {`,
    `  cat(jsonlite::toJSON(res, auto_unbox = TRUE))`,
    `} else {`,
    `  cat(paste(res, collapse = " "))`,
    `}`
  ].join("\n");

  try {
    const stdout = execFileSync("Rscript", ["-e", script], {
      encoding: "utf8"
    });
    const trimmed = stdout.trim();
    if (!trimmed) return null;
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  } catch (err) {
    wrapSpawnError("R (Rscript)", "Install R (https://www.r-project.org) to use `r.run()`.", err);
  }
}

export function runC(code: string, cacheRoot: string): string {
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  const cacheDir = path.join(cacheRoot, ".th-cache", "c");
  fs.mkdirSync(cacheDir, { recursive: true });
  const srcPath = path.join(cacheDir, `${hash}.c`);
  const binPath = path.join(cacheDir, hash);
  try {
    if (!fs.existsSync(binPath)) {
      pruneCacheDir(cacheDir);
      const fullSrc = /\bint\s+main\s*\(/.test(code)
        ? code
        : `#include <stdio.h>\nint main(void) {\n${code}\nreturn 0;\n}\n`;
      fs.writeFileSync(srcPath, fullSrc, "utf8");
      execFileSync("cc", ["-O2", srcPath, "-o", binPath], { encoding: "utf8" });
    }
    return execFileSync(binPath, [], { encoding: "utf8" }).trim();
  } catch (err) {
    wrapSpawnError("C compiler (cc)", "Install Xcode Command Line Tools or gcc to use `c.run()`.", err);
  }
}

export function runCpp(code: string, cacheRoot: string): string {
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  const cacheDir = path.join(cacheRoot, ".th-cache", "cpp");
  fs.mkdirSync(cacheDir, { recursive: true });
  const srcPath = path.join(cacheDir, `${hash}.cpp`);
  const binPath = path.join(cacheDir, hash);
  try {
    if (!fs.existsSync(binPath)) {
      pruneCacheDir(cacheDir);
      const fullSrc = /\bint\s+main\s*\(/.test(code)
        ? code
        : `#include <iostream>\nint main() {\n${code}\nreturn 0;\n}\n`;
      fs.writeFileSync(srcPath, fullSrc, "utf8");
      execFileSync("c++", ["-std=c++20", "-O2", srcPath, "-o", binPath], { encoding: "utf8" });
    }
    return execFileSync(binPath, [], { encoding: "utf8" }).trim();
  } catch (err) {
    wrapSpawnError("C++ compiler (c++)", "Install Xcode Command Line Tools or g++ to use `cpp.run()`.", err);
  }
}

export function runDotnet(code: string, cacheRoot: string): string {
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  const cacheDir = path.join(cacheRoot, ".th-cache", "dotnet");
  fs.mkdirSync(cacheDir, { recursive: true });
  const srcPath = path.join(cacheDir, `${hash}.csx`);
  try {
    fs.writeFileSync(srcPath, code, "utf8");
    return execFileSync("dotnet-script", [srcPath], { encoding: "utf8" }).trim();
  } catch (err) {
    wrapSpawnError("C# / .NET (dotnet-script)", "Install .NET SDK + `dotnet tool install -g dotnet-script` to use `dotnet.run()`.", err);
  }
}

const ADAPTER_REGISTRY = new Map<string, LanguageAdapter>();

export function registerAdapter(adapter: LanguageAdapter): void {
  ADAPTER_REGISTRY.set(adapter.name, adapter);
}

export function getAdapter(name: string): LanguageAdapter | undefined {
  return ADAPTER_REGISTRY.get(name);
}

export function listAdapters(): LanguageAdapter[] {
  return Array.from(ADAPTER_REGISTRY.values());
}

// Built-in core language plugins
registerAdapter({
  name: "py",
  description: "Python 3 ML & data adapter (isolated .typehuman/venv + JSON IPC)",
  run: (code, input, ctx) => runPython(code, input, ctx.cacheRoot)
});

registerAdapter({
  name: "rust",
  description: "Native Rust adapter (cached via rustc)",
  run: (code, _input, ctx) => runRust(code, ctx.cacheRoot)
});

registerAdapter({
  name: "go",
  description: "Native Go adapter (cached via go build)",
  run: (code, input, ctx) => runGo(code, input, ctx.cacheRoot)
});

registerAdapter({
  name: "php",
  description: "PHP 8+ adapter (JSON IPC)",
  run: (code, input) => runPhp(code, input)
});

registerAdapter({
  name: "r",
  description: "R statistical & data science adapter (Rscript)",
  run: (code, input) => runR(code, input)
});

registerAdapter({
  name: "c",
  description: "Native C adapter (cached via cc)",
  run: (code, _input, ctx) => runC(code, ctx.cacheRoot)
});

registerAdapter({
  name: "cpp",
  description: "Native C++20 adapter (cached via c++)",
  run: (code, _input, ctx) => runCpp(code, ctx.cacheRoot)
});

registerAdapter({
  name: "dotnet",
  description: "C# / .NET script adapter (dotnet-script)",
  run: (code, _input, ctx) => runDotnet(code, ctx.cacheRoot)
});
