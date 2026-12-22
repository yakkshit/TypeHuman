export interface CapabilityManifest {
  fs: boolean | string;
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

/**
 * Normalizes TypeHuman (.th) syntax into a TypeScript-parseable form while
 * extracting the `allow { ... }` capability manifest.
 */
export function preprocessThSource(source: string): PreprocessResult {
  const capabilities: CapabilityManifest = { ...DEFAULT_CAPABILITIES };

  // Extract `allow { ... }` block if present
  const allowRegex = /^\s*allow\s*\{([^}]*)\}\s*;?/gm;
  const withoutAllow = source.replace(allowRegex, (_match, body: string) => {
    const entries = body
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const entry of entries) {
      const [rawKey, rawVal] = entry.split(":").map((s) => s.trim());
      if (!rawKey || rawVal === undefined) continue;
      if (rawKey === "net") {
        capabilities.net = rawVal === "true";
      } else if (rawKey === "exec") {
        capabilities.exec = rawVal === "true";
      } else if (rawKey === "fs") {
        if (rawVal === "true") capabilities.fs = true;
        else if (rawVal === "false") capabilities.fs = false;
        else capabilities.fs = rawVal.replace(/^["']|["']$/g, "");
      }
    }
    return "";
  });

  const { masked, restore } = maskStringsAndComments(withoutAllow);

  // Normalize Unicode math & comparison symbols safely outside strings/comments
  let tsLike = masked
    .replace(/≠/g, "!=")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/∑\s*\(/g, "sum(")
    .replace(/∫\s*\(/g, "integrate(")
    .replace(/∂\s*\(/g, "deriv(")
    .replace(/√\s*\(/g, "sqrt(")
    .replace(/(?<![A-Za-z0-9_])π(?![A-Za-z0-9_])/g, "PI")
    .replace(/(?<![A-Za-z0-9_])τ(?![A-Za-z0-9_])/g, "TAU")
    .replace(/(?<![A-Za-z0-9_])∞(?![A-Za-z0-9_])/g, "INF");

  // Transform `test "name" {` (where string literal is masked as __TH_LIT_n__) into `__th_test(__TH_LIT_n__, () => {`
  tsLike = tsLike.replace(
    /\btest\s+(__TH_LIT_\d+__)\s*\{/g,
    (_m, label: string) => `__th_test(${label}, () => {`
  );

  // Transform `fn name(params) -> RetType {` into `function name(params): RetType {`
  tsLike = tsLike.replace(
    /\bfn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*->\s*([A-Za-z_][A-Za-z0-9_]*)\s*\{/g,
    (_m, name: string, params: string, ret: string) =>
      `function ${name}(${mapTypeNames(params)}): ${mapSingleType(ret)} {`
  );

  // Transform `fn name(params) {` (void/inferred return) into `function name(params) {`
  tsLike = tsLike.replace(
    /\bfn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*\{/g,
    (_m, name: string, params: string) =>
      `function ${name}(${mapTypeNames(params)}) {`
  );

  // Restore test block closing braces (`__th_test(..., () => { ... })`)?
  // Note: user writes `test "name" { ... }` so we balance `{` -> `});` via a lightweight brace scan.
  tsLike = closeTestBlocks(tsLike);

  return { tsLikeSource: restore(tsLike), capabilities };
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
