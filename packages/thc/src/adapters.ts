import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
const ffiSymbolCache = new Map<string, (...args: number[]) => number>();

function tryCallCNativeFfi(
  hdr: string,
  fnName: string,
  args: number[],
  cacheRoot: string
): number | null {
  if (typeof (globalThis as { Bun?: unknown }).Bun === "undefined") return null;
  if (args.length > 4 || !args.every((a) => typeof a === "number" && Number.isFinite(a))) {
    return null;
  }
  const cacheKey = `${hdr}:${fnName}:${args.length}`;
  const cachedFn = ffiSymbolCache.get(cacheKey);
  if (cachedFn) return cachedFn(...args);

  try {
    const { dlopen, FFIType } = require("bun:ffi") as {
      dlopen: (p: string, symbols: Record<string, { args: unknown[]; returns: unknown }>) => {
        symbols: Record<string, (...a: number[]) => number>;
      };
      FFIType: { f64: unknown };
    };
    const ext = process.platform === "darwin" ? "dylib" : process.platform === "win32" ? "dll" : "so";
    const hash = crypto.createHash("sha256").update(cacheKey).digest("hex");
    const cacheDir = path.join(cacheRoot, ".th-cache", "c-ffi");
    fs.mkdirSync(cacheDir, { recursive: true });
    const srcPath = path.join(cacheDir, `${hash}.c`);
    const libPath = path.join(cacheDir, `lib${hash}.${ext}`);

    if (!fs.existsSync(libPath)) {
      pruneCacheDir(cacheDir);
      const params = args.map((_, i) => `double a${i}`).join(", ") || "void";
      const callArgs = args.map((_, i) => `a${i}`).join(", ");
      const cSrc = `#include <${hdr}>\ndouble __th_entry(${params}) {\n  return (double)${fnName}(${callArgs});\n}\n`;
      fs.writeFileSync(srcPath, cSrc, "utf8");
      try {
        execFileSync("cc", ["-shared", "-O2", "-fPIC", srcPath, "-o", libPath], { encoding: "utf8" });
      } finally {
        fs.rmSync(srcPath, { force: true });
      }
    }

    const lib = dlopen(libPath, {
      __th_entry: {
        args: args.map(() => FFIType.f64),
        returns: FFIType.f64
      }
    });
    ffiSymbolCache.set(cacheKey, lib.symbols.__th_entry);
    return lib.symbols.__th_entry(...args);
  } catch {
    return null;
  }
}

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
      fs.rmSync(old.full, { recursive: true, force: true });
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
  return importAdapterModule("py", moduleName, cacheRoot);
}

function formatScalarArg(val: unknown): string {
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "string") return JSON.stringify(val);
  return JSON.stringify(val ?? null);
}

/**
 * Uniformly invokes a library or stdlib function in any registered language:
 * `py.call("math.factorial", 5)`, `php.call("strlen", "hello")`,
 * `go.call("math.Sqrt", 16)`, `rust.call("i32::abs", -7)`,
 * `r.call("mean", [10, 20, 30])`, `c.call("math.h:sqrt", 16)`,
 * `cpp.call("cmath:std::sqrt", 16)`, `dotnet.call("System.Math.Sqrt", 16)`.
 */
export function callAdapterFunction(
  lang: string,
  target: string,
  args: unknown[],
  cacheRoot: string
): unknown {
  if (lang === "py") return callPythonFunction(target, args, cacheRoot);

  if (lang === "php") {
    const code = `
$args = $data ?? [];
if (!is_array($args)) $args = [$args];
return call_user_func_array(${JSON.stringify(target)}, $args);
`;
    return runPhp(code, args);
  }

  if (lang === "r") {
    const code = `
args_list <- as.list(data)
do.call(${JSON.stringify(target)}, args_list)
`;
    return runR(code, args);
  }

  if (lang === "go") {
    const parts = target.split(".");
    const pkg = parts.length > 1 ? parts.slice(0, -1).join("/") : "math";
    const fnName = parts[parts.length - 1];
    const goArgs = args.map(formatScalarArg).join(", ");
    const code = `
package main
import (
  "encoding/json"
  "fmt"
  "${pkg}"
)
func main() {
  res := ${path.posix.basename(pkg)}.${fnName}(${goArgs})
  b, _ := json.Marshal(res)
  fmt.Print(string(b))
}
`;
    const raw = runGo(code, {}, cacheRoot);
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }

  if (lang === "rust") {
    const rustArgs = args.map((a) => (typeof a === "number" && Number.isInteger(a) ? `${a}_i64` : formatScalarArg(a))).join(", ");
    const code = `
fn main() {
    let res = ${target}(${rustArgs});
    println!("{:?}", res);
}
`;
    return runRust(code, cacheRoot);
  }

  if (lang === "c") {
    const [hdr, fnName] = target.includes(":") ? target.split(":", 2) : ["math.h", target];
    if (args.every((a) => typeof a === "number")) {
      const ffiRes = tryCallCNativeFfi(hdr, fnName, args as number[], cacheRoot);
      if (ffiRes !== null) return ffiRes;
    }
    const cArgs = args.map(formatScalarArg).join(", ");
    const code = `
#include <stdio.h>
#include <${hdr}>
int main(void) {
    printf("%g", (double)${fnName}(${cArgs}));
    return 0;
}
`;
    const out = runC(code, cacheRoot);
    const num = Number(out);
    return Number.isNaN(num) ? out : num;
  }

  if (lang === "cpp") {
    const [hdr, fnName] = target.includes(":") ? target.split(":", 2) : ["cmath", target];
    const cppArgs = args.map(formatScalarArg).join(", ");
    const code = `
#include <stdio.h>
#include <${hdr}>
int main() {
    printf("%g", (double)${fnName}(${cppArgs}));
    return 0;
}
`;
    const out = runCpp(code, cacheRoot);
    const num = Number(out);
    return Number.isNaN(num) ? out : num;
  }

  if (lang === "dotnet") {
    const csArgs = args.map(formatScalarArg).join(", ");
    const code = `Console.Write(${target}(${csArgs}));`;
    return runDotnet(code, cacheRoot);
  }

  if (lang === "zig") {
    const zigArgs = args.map(formatScalarArg).join(", ");
    const code = `
const std = @import("std");
pub fn main() !void {
    const out = std.${target}(${zigArgs});
    std.debug.print("{}", .{out});
}
`;
    return runZig(code, cacheRoot);
  }

  throw new Error(`Unsupported language adapter for call(): ${lang}`);
}

/**
 * Returns a proxy object so any `.th` file can import and call functions
 * from any supported language: `goMath = go.import("math"); goMath.Sqrt(16)`
 */
export function importAdapterModule(lang: string, moduleName: string, cacheRoot: string) {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop !== "string") return undefined;
        if (prop === "call") {
          return (fnName: string, ...args: unknown[]) =>
            callAdapterFunction(lang, `${moduleName}.${fnName}`, args, cacheRoot);
        }
        const sep = lang === "rust" ? "::" : lang === "c" || lang === "cpp" ? ":" : ".";
        return (...args: unknown[]) =>
          callAdapterFunction(lang, `${moduleName}${sep}${prop}`, args, cacheRoot);
      }
    }
  );
}

export function buildAdapterBindings(
  caps: { exec: boolean; net: boolean | string[] },
  rootDir: string,
  onTiming?: (adapterName: string, ms: number) => void
) {
  const bindings: Record<
    string,
    {
      run: (code: string, input?: unknown) => unknown;
      call: (target: string, ...args: unknown[]) => unknown;
      import: (modName: string) => unknown;
      require?: (pkgs: string | string[]) => unknown;
    }
  > = {};

  for (const adapter of listAdapters()) {
    bindings[adapter.name] = {
      run: (code: string, input: unknown = {}) => {
        if (!caps.exec) {
          throw new Error(
            `CapabilityError [exec]: Polyglot bridge \`${adapter.name}.run()\` is disabled. Add \`allow { exec: true }\` to permit it.`
          );
        }
        const t0 = performance.now();
        const out = adapter.run(code, input, { cacheRoot: rootDir });
        if (onTiming) onTiming(adapter.name, performance.now() - t0);
        return out;
      },
      call: (target: string, ...args: unknown[]) => {
        if (!caps.exec) {
          throw new Error(
            `CapabilityError [exec]: Polyglot bridge \`${adapter.name}.call()\` is disabled. Add \`allow { exec: true }\` to permit it.`
          );
        }
        return callAdapterFunction(adapter.name, target, args, rootDir);
      },
      import: (modName: string) => {
        if (!caps.exec) {
          throw new Error(
            `CapabilityError [exec]: Polyglot bridge \`${adapter.name}.import()\` is disabled. Add \`allow { exec: true }\` to permit it.`
          );
        }
        return importAdapterModule(adapter.name, modName, rootDir);
      },
      ...(adapter.name === "py"
        ? {
            require: (pkgs: string | string[]) => {
              if (!caps.exec || !caps.net) {
                throw new Error(
                  "CapabilityError [net]: py.require() needs `allow { exec: true, net: true }` to create .typehuman/venv and lock packages."
                );
              }
              return requirePythonPackages(pkgs, rootDir);
            }
          }
        : {})
    };
  }
  return bindings;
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
      try {
        execFileSync("rustc", ["-O", srcPath, "-o", binPath], {
          encoding: "utf8"
        });
      } finally {
        fs.rmSync(srcPath, { force: true });
      }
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
      try {
        execFileSync("go", ["build", "-o", binPath, srcPath], {
          encoding: "utf8"
        });
      } finally {
        fs.rmSync(srcPath, { force: true });
      }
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
      try {
        execFileSync("cc", ["-O2", srcPath, "-o", binPath], { encoding: "utf8" });
      } finally {
        fs.rmSync(srcPath, { force: true });
      }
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
      try {
        execFileSync("c++", ["-std=c++20", "-O2", srcPath, "-o", binPath], { encoding: "utf8" });
      } finally {
        fs.rmSync(srcPath, { force: true });
      }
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
    if (!fs.existsSync(srcPath)) {
      pruneCacheDir(cacheDir);
      fs.writeFileSync(srcPath, code, "utf8");
    }
    return execFileSync("dotnet-script", [srcPath], { encoding: "utf8" }).trim();
  } catch (err) {
    wrapSpawnError("C# / .NET (dotnet-script)", "Install .NET SDK + `dotnet tool install -g dotnet-script` to use `dotnet.run()`.", err);
  }
}

export function runZig(code: string, cacheRoot: string): string {
  const hash = crypto.createHash("sha256").update(code).digest("hex");
  const cacheDir = path.join(cacheRoot, ".th-cache", "zig");
  fs.mkdirSync(cacheDir, { recursive: true });

  const srcPath = path.join(cacheDir, `${hash}.zig`);
  const binPath = path.join(cacheDir, hash);
  try {
    if (!fs.existsSync(binPath)) {
      pruneCacheDir(cacheDir);
      fs.writeFileSync(srcPath, code, "utf8");
      try {
        execFileSync("zig", ["build-exe", srcPath, `-femit-bin=${binPath}`, "-O", "ReleaseFast"], {
          stdio: "pipe"
        });
      } finally {
        fs.rmSync(srcPath, { force: true });
      }
    }
    return execFileSync(binPath, [], { encoding: "utf8" }).trim();
  } catch (err) {
    wrapSpawnError("Zig (zig)", "Install Zig (https://ziglang.org) to use `zig.run()`.", err);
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

registerAdapter({
  name: "zig",
  description: "Native Zig adapter (cached via zig build-exe)",
  run: (code, _input, ctx) => runZig(code, ctx.cacheRoot)
});
