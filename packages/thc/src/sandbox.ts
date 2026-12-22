import fs from "node:fs";
import path from "node:path";
import { CapabilityManifest } from "./preprocessor.js";

export class CapabilityError extends Error {
  constructor(capability: string, detail: string) {
    super(`Permission denied [${capability}]: ${detail}`);
    this.name = "CapabilityError";
  }
}

function globToRegex(pattern: string): RegExp {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*/g, "::DOUBLE_STAR::")
    .replace(/\*/g, "[^/]*")
    .replace(/::DOUBLE_STAR::/g, ".*");
  return new RegExp(`^${escaped}$`);
}

function matchesAllowedFs(
  fsCap: boolean | string | string[],
  targetPath: string,
  baseDir: string
): string {
  if (fsCap === false) {
    throw new CapabilityError(
      "fs",
      `Filesystem access is disabled. Add \`allow { fs: "${targetPath}" }\` or configure .typehuman/permissions.json.`
    );
  }

  const resolvedTarget = path.resolve(baseDir, targetPath);
  if (fsCap === true) return resolvedTarget;

  const patterns = Array.isArray(fsCap) ? fsCap : [fsCap];
  const relFromBase = path.relative(baseDir, resolvedTarget).replace(/\\/g, "/");

  for (const pat of patterns) {
    const cleanPat = pat.replace(/^\.\//, "");
    if (pat.includes("*")) {
      if (globToRegex(cleanPat).test(relFromBase)) {
        return resolvedTarget;
      }
    } else {
      const allowedRoot = path.resolve(baseDir, pat);
      const rel = path.relative(allowedRoot, resolvedTarget);
      if (!rel.startsWith("..") && !path.isAbsolute(rel)) {
        return resolvedTarget;
      }
    }
  }

  throw new CapabilityError(
    "fs",
    `Path "${targetPath}" is outside allowed fs rules (${JSON.stringify(patterns)}).`
  );
}

/**
 * Loads central `.typehuman/permissions.json` policy if present.
 */
export function loadProjectPermissions(
  baseDir: string,
  relFile: string
): Partial<CapabilityManifest> {
  const policyPath = path.join(baseDir, ".typehuman", "permissions.json");
  if (!fs.existsSync(policyPath)) return {};
  try {
    const raw = JSON.parse(fs.readFileSync(policyPath, "utf8")) as {
      default?: Partial<CapabilityManifest>;
      rules?: Record<string, Partial<CapabilityManifest>>;
    };
    let merged: Partial<CapabilityManifest> = { ...(raw.default ?? {}) };
    const normalizedFile = relFile.replace(/\\/g, "/").replace(/^\.\//, "");
    for (const [pattern, perms] of Object.entries(raw.rules ?? {})) {
      if (globToRegex(pattern.replace(/^\.\//, "")).test(normalizedFile)) {
        merged = { ...merged, ...perms };
      }
    }
    return merged;
  } catch {
    return {};
  }
}

/**
 * Creates a capability-enforced OS API exposed to `.th` programs at runtime.
 */
export function createSandboxedOs(
  capabilities: CapabilityManifest,
  baseDir: string
) {
  return {
    readText(filePath: string): string {
      const safePath = matchesAllowedFs(capabilities.fs, filePath, baseDir);
      return fs.readFileSync(safePath, "utf8");
    },
    writeText(filePath: string, content: string): void {
      const safePath = matchesAllowedFs(capabilities.fs, filePath, baseDir);
      fs.mkdirSync(path.dirname(safePath), { recursive: true });
      fs.writeFileSync(safePath, content, "utf8");
    },
    netAllowed(): boolean {
      return capabilities.net;
    },
    execAllowed(): boolean {
      return capabilities.exec;
    }
  };
}
