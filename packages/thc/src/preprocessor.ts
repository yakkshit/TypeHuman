import fs from "node:fs";
import path from "node:path";

export interface CapabilityManifest {
  fs: boolean | string | string[];
  net: boolean;
  exec: boolean;
}

export interface PreprocessResult {
  tsLikeSource: string;
  capabilities: CapabilityManifest;
}

const DEFAULT_CAPABILITIES: CapabilityManifest = {
  fs: false,
  net: false,
  exec: false
};

/**
 * Masks string literals and comments so math symbol & keyword rewrites
 * never corrupt user strings (e.g. `print("π ≈ 3.14")`) or comments.
 */
function maskStringsAndComments(source: string): {
  masked: string;
  restore: (text: string) => string;
} {
  const saved: string[] = [];
  const tokenRegex =
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g;

  const masked = source.replace(tokenRegex, (match) => {
    const idx = saved.length;
    saved.push(match);
    return `__TH_LIT_${idx}__`;
  });

  return {
    masked,
    restore: (text: string) =>
      text.replace(/__TH_LIT_(\d+)__/g, (_m, i) => saved[Number(i)] ?? "")
  };
}

function parseAllowBody(body: string, capabilities: CapabilityManifest): void {
  // Match key: [array] or key: value
  const entryRegex = /(fs|net|exec)\s*:\s*(\[[^\]]*\]|"[^"]*"|'[^']*'|true|false)/g;
  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(body)) !== null) {
    const key = match[1];
    const rawVal = match[2].trim();
    if (key === "net") {
      capabilities.net = rawVal === "true";
    } else if (key === "exec") {
      capabilities.exec = rawVal === "true";
    } else if (key === "fs") {
      if (rawVal === "true") capabilities.fs = true;
      else if (rawVal === "false") capabilities.fs = false;
      else if (rawVal.startsWith("[")) {
        const items = rawVal
          .slice(1, -1)
          .split(",")
          .map((s) => s.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean);
        capabilities.fs = items;
      } else {
        capabilities.fs = rawVal.replace(/^["']|["']$/g, "");
      }
    }
  }
}

function resolvePackageEntry(baseDir: string, pkgName: string): string | null {
  let cur = path.resolve(baseDir);
  while (true) {
    // 1. Native TypeHuman safe package directory (.typehuman/pkgs/<pkgName>) — zero postinstall scripts
    const thPkgDir = path.join(cur, ".typehuman", "pkgs", pkgName);
    if (fs.existsSync(thPkgDir)) {
      const thManifest = path.join(thPkgDir, "th.json");
      if (fs.existsSync(thManifest)) {
        const meta = JSON.parse(fs.readFileSync(thManifest, "utf8")) as { main?: string; entry?: string };
        const entry = meta.main ?? meta.entry;
        if (entry) return path.resolve(thPkgDir, entry);
      }
      const indexTh = path.join(thPkgDir, "index.th");
      if (fs.existsSync(indexTh)) return indexTh;
    }

    // 2. Fallback: node_modules/<pkgName>
    const pkgDir = path.join(cur, "node_modules", pkgName);
    if (fs.existsSync(pkgDir)) {
      const thManifest = path.join(pkgDir, "th.json");
      if (fs.existsSync(thManifest)) {
        const meta = JSON.parse(fs.readFileSync(thManifest, "utf8")) as { main?: string; entry?: string };
        const entry = meta.main ?? meta.entry;
        if (entry) return path.resolve(pkgDir, entry);
      }
      const indexTh = path.join(pkgDir, "index.th");
      if (fs.existsSync(indexTh)) return indexTh;
    }
    const parent = path.dirname(cur);
    if (parent === cur) return null;
    cur = parent;
  }
}

/**
 * Resolves both namespaced (`use math from "pkg"`) and bare (`use "./file.th"`)
 * module imports, isolating namespaced modules so identical function names
 * across packages never collide.
 */
function resolveUseImports(
  source: string,
  baseDir?: string,
  visited = new Set<string>(),
  seenAliases = new Set<string>()
): string {
  if (!baseDir) return source;

  // 1. Namespaced imports: `use alias from "pkg-or-path"`
  let result = source.replace(
    /^\s*use\s+([A-Za-z_][A-Za-z0-9_]*)\s+from\s+["']([^"']+)["']\s*;?\s*$/gm,
    (_m, alias: string, spec: string) => {
      if (seenAliases.has(alias)) {
        throw new Error(`Duplicate import alias "${alias}". Choose a unique alias.`);
      }
      seenAliases.add(alias);

      const target = spec.endsWith(".th") || spec.startsWith(".")
        ? path.resolve(baseDir, spec)
        : resolvePackageEntry(baseDir, spec);

      if (!target || !fs.existsSync(target)) {
        throw new Error(`Imported .th module not found: ${spec}`);
      }
      if (visited.has(target)) {
        throw new Error(`Circular .th import detected: ${spec}`);
      }
      visited.add(target);
      const child = fs.readFileSync(target, "utf8");
      const stripped = child.replace(/^\s*allow\s*\{[\s\S]*?\}\s*;?/gm, "");
      const resolvedChild = resolveUseImports(
        stripped,
        path.dirname(target),
        new Set(visited),
        new Set()
      );
      const exportedFns = Array.from(
        resolvedChild.matchAll(/\bfn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/g)
      ).map((m) => m[1]);
      const uniqueExports = Array.from(new Set(exportedFns));
      return `const ${alias} = (() => {\n${resolvedChild}\nreturn { ${uniqueExports.join(", ")} };\n})();`;
    }
  );

  // 2. Bare imports: `use "./file.th"` or `use "pkg-name"`
  result = result.replace(
    /^\s*use\s+["']([^"']+)["']\s*;?\s*$/gm,
    (_m, spec: string) => {
      const target = spec.endsWith(".th") || spec.startsWith(".")
        ? path.resolve(baseDir, spec)
        : resolvePackageEntry(baseDir, spec);

      if (!target || !fs.existsSync(target)) {
        throw new Error(`Imported .th module not found: ${spec}`);
      }
      if (visited.has(target)) {
        throw new Error(`Circular .th import detected: ${spec}`);
      }
      visited.add(target);
      const child = fs.readFileSync(target, "utf8");
      const stripped = child.replace(/^\s*allow\s*\{[\s\S]*?\}\s*;?/gm, "");
      return resolveUseImports(stripped, path.dirname(target), visited, seenAliases);
    }
  );

  return result;
}

/**
 * Normalizes TypeHuman (.th) syntax into a TypeScript-parseable form while
 * extracting the `allow { ... }` capability manifest and preserving line numbers.
 */
export function preprocessThSource(
  source: string,
  baseDir?: string
): PreprocessResult {
  const capabilities: CapabilityManifest = { ...DEFAULT_CAPABILITIES };

  // Extract `allow { ... }` (supports single-line & multi-line) while preserving line count
  const allowRegex = /^\s*allow\s*\{([\s\S]*?)\}\s*;?/gm;
  const withoutAllow = source.replace(allowRegex, (fullMatch, body: string) => {
    parseAllowBody(body, capabilities);
    const newlineCount = (fullMatch.match(/\n/g) ?? []).length;
    return "\n".repeat(newlineCount);
  });

  const withImports = resolveUseImports(withoutAllow, baseDir);
  const { masked, restore } = maskStringsAndComments(withImports);

  // Normalize Unicode math & comparison symbols safely outside strings/comments
  let tsLike = masked
    .replace(/≠/g, "!=")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/·/g, "*")
    .replace(/∑\s*\(/g, "sum(")
    .replace(/∫\s*\(/g, "integrate(")
    .replace(/∂\s*\(/g, "deriv(")
    .replace(/√\s*\(/g, "sqrt(")
    .replace(/(?<![A-Za-z0-9_])π(?![A-Za-z0-9_])/g, "PI")
    .replace(/(?<![A-Za-z0-9_])τ(?![A-Za-z0-9_])/g, "TAU")
    .replace(/(?<![A-Za-z0-9_])∞(?![A-Za-z0-9_])/g, "INF");

  // Transform `test "name" {` into `__th_test(__TH_LIT_n__, () => {`
  tsLike = tsLike.replace(
    /\btest\s+(__TH_LIT_\d+__)\s*\{/g,
    (_m, label: string) => `__th_test(${label}, () => {`
  );

  // Transform `repeat N times {` into a clean loop
  tsLike = tsLike.replace(
    /\brepeat\s+(\d+)\s+times\s*\{/g,
    (_m, count: string) => `for (let __th_rep = 0; __th_rep < ${count}; __th_rep++) {`
  );

  // Optimize `∑(a..b)` / `sum(a..b)` integer ranges to O(1) closed-form arithmetic (zero allocation)
  tsLike = tsLike.replace(
    /(?:∑|sum)\s*\(\s*(\d+)\s*\.\.\s*(\d+)\s*\)/g,
    (_m, a: string, b: string) =>
      `(((${b}) >= (${a})) ? ((((${b}) - (${a}) + 1) * ((${a}) + (${b}))) / 2) : 0)`
  );

  // Transform `a..b` inclusive integer ranges (e.g. `1..5` -> [1, 2, 3, 4, 5])
  tsLike = tsLike.replace(
    /(\d+)\s*\.\.\s*(\d+)/g,
    (_m, a: string, b: string) =>
      `Array.from({ length: Math.max(0, (${b}) - (${a}) + 1) }, (_, __i) => (${a}) + __i)`
  );

  // Transform `expr or stop(...)` into nullish fallback `expr ?? stop(...)`
  tsLike = tsLike.replace(/\bor\s+(stop\s*\()/g, "?? $1");

  // Transform `unless (cond) {` or `unless cond {` into `if (!(cond)) {`
  tsLike = tsLike.replace(
    /^\s*unless\s+(.+?)\s*\{/gm,
    (_m, cond: string) => `if (!(${cond})) {`
  );

  // Transform safe visual pointer `p -> target` (distinct from `fn ... -> RetType`)
  tsLike = tsLike.replace(
    /^(\s*)([A-Za-z_][A-Za-z0-9_]*)\s*->\s*([A-Za-z_][A-Za-z0-9_.]*)\s*;?\s*$/gm,
    (_m, indent: string, ptrName: string, targetName: string) =>
      `${indent}${ptrName} = __th_ptr(() => ${targetName}, "${targetName}")`
  );

  // Transform left-to-right dataflow pipes `a |> f |> g` into `g(f(a))`
  while (/\|>/.test(tsLike)) {
    const next = tsLike.replace(
      /([A-Za-z0-9_$.()[\]]+)\s*\|>\s*([A-Za-z_][A-Za-z0-9_.]*)/,
      (_m, lhs: string, fnName: string) => `${fnName}(${lhs})`
    );
    if (next === tsLike) break;
    tsLike = next;
  }

  // Transform `fn name(params) -> RetType {` into `function name(params): RetType {`
  tsLike = tsLike.replace(
    /\bfn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*->\s*([A-Za-z_][A-Za-z0-9_<>[\]]*)\s*\{/g,
    (_m, name: string, params: string, ret: string) =>
      `function ${name}(${mapTypeNames(params)}): ${mapSingleType(ret)} {`
  );

  // Transform `fn name(params) {` (void/inferred return) into `function name(params) {`
  tsLike = tsLike.replace(
    /\bfn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*\{/g,
    (_m, name: string, params: string) =>
      `function ${name}(${mapTypeNames(params)}) {`
  );

  // Map TypeHuman primitive type annotations (`str`, `int`, `float`, `bool`, `decimal`)
  tsLike = tsLike.replace(
    /:\s*(int|float|str|bool|decimal)\b/g,
    (_m, t: string) => `: ${mapSingleType(t)}`
  );

  tsLike = stripFunctionKeywordInClasses(tsLike);
  tsLike = closeTestBlocks(tsLike);

  return { tsLikeSource: restore(tsLike), capabilities };
}

function stripFunctionKeywordInClasses(code: string): string {
  // Replace `function name(` with `name(` when directly inside a `class ... { ... }` body
  let out = "";
  let i = 0;
  let braceDepth = 0;
  const classDepths: number[] = [];

  while (i < code.length) {
    if (code.slice(i).match(/^class\b/)) {
      const braceIdx = code.indexOf("{", i);
      if (braceIdx !== -1) {
        out += code.slice(i, braceIdx + 1);
        braceDepth++;
        classDepths.push(braceDepth);
        i = braceIdx + 1;
        continue;
      }
    }
    const ch = code[i];
    if (ch === "{") {
      braceDepth++;
      out += ch;
      i++;
      continue;
    }
    if (ch === "}") {
      if (classDepths.length > 0 && classDepths[classDepths.length - 1] === braceDepth) {
        classDepths.pop();
      }
      braceDepth = Math.max(0, braceDepth - 1);
      out += ch;
      i++;
      continue;
    }
    const inClassBody =
      classDepths.length > 0 && braceDepth === classDepths[classDepths.length - 1];
    if (inClassBody && code.slice(i).match(/^function\s+[A-Za-z_][A-Za-z0-9_]*\s*\(/)) {
      i += "function ".length;
      while (i < code.length && code[i] === " ") i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function closeTestBlocks(code: string): string {
  const marker = "__th_test(";
  let out = "";
  let i = 0;

  while (i < code.length) {
    const idx = code.indexOf(marker, i);
    if (idx === -1) {
      out += code.slice(i);
      break;
    }
    out += code.slice(i, idx);
    const arrowIdx = code.indexOf("() => {", idx);
    if (arrowIdx === -1) {
      out += code.slice(idx);
      break;
    }
    const bodyStart = arrowIdx + "() => {".length;
    out += code.slice(idx, bodyStart);

    let depth = 1;
    let j = bodyStart;
    while (j < code.length && depth > 0) {
      if (code[j] === "{") depth++;
      else if (code[j] === "}") depth--;
      j++;
    }
    out += code.slice(bodyStart, j - 1) + "});";
    i = j;
  }

  return out;
}

function mapSingleType(t: string): string {
  switch (t.trim()) {
    case "int":
    case "float":
    case "decimal":
      return "number";
    case "str":
      return "string";
    case "bool":
      return "boolean";
    default:
      return t.trim();
  }
}

function mapTypeNames(params: string): string {
  if (!params.trim()) return params;
  return params
    .split(",")
    .map((param) => {
      const idx = param.indexOf(":");
      if (idx === -1) return param;
      const name = param.slice(0, idx);
      const typePart = param.slice(idx + 1);
      return `${name}: ${mapSingleType(typePart)}`;
    })
    .join(",");
}
