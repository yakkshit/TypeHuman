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

  return { tsLikeSource: restore(tsLike), capabilities };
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
