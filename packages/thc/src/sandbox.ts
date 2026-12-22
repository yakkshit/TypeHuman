import fs from "node:fs";
import path from "node:path";
import { CapabilityManifest } from "./preprocessor.js";

export class CapabilityError extends Error {
  constructor(capability: string, detail: string) {
    super(`Permission denied [${capability}]: ${detail}`);
    this.name = "CapabilityError";
  }
}

function assertFsAllowed(
  capabilities: CapabilityManifest,
  targetPath: string,
  baseDir: string
): string {
  if (capabilities.fs === false) {
    throw new CapabilityError(
      "fs",
      `Filesystem access is disabled. Add \`allow { fs: "${targetPath}" }\` to permit it.`
    );
  }
  const resolvedTarget = path.resolve(baseDir, targetPath);
  if (typeof capabilities.fs === "string") {
    const allowedRoot = path.resolve(baseDir, capabilities.fs);
    const rel = path.relative(allowedRoot, resolvedTarget);
    if (rel.startsWith("..") || path.isAbsolute(rel)) {
      throw new CapabilityError(
        "fs",
        `Path "${targetPath}" is outside allowed directory "${capabilities.fs}".`
      );
    }
  }
  return resolvedTarget;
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
      const safePath = assertFsAllowed(capabilities, filePath, baseDir);
      return fs.readFileSync(safePath, "utf8");
    },
    writeText(filePath: string, content: string): void {
      const safePath = assertFsAllowed(capabilities, filePath, baseDir);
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
