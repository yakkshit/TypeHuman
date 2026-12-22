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
 * Normalizes TypeHuman (.th) syntax into a TypeScript-parseable form while
 * extracting the `allow { ... }` capability manifest.
 */
export function preprocessThSource(source: string): PreprocessResult {
  const capabilities: CapabilityManifest = { ...DEFAULT_CAPABILITIES };

  // Extract `allow { ... }` block if present
  const allowRegex = /^\s*allow\s*\{([^}]*)\}\s*;?/gm;
  let tsLike = source.replace(allowRegex, (_match, body: string) => {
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

  return { tsLikeSource: tsLike, capabilities };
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
