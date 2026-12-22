import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Polyglot Python adapter: executes Python code with structured JSON input
 * and returns parsed JSON output (foundation for Apache Arrow IPC in ML).
 */
export function runPython(code: string, input: unknown = {}): unknown {
  const wrapper = `
import json, sys
_input = json.loads(sys.stdin.read() or "{}")
def _th_user(data):
${code
  .split("\n")
  .map((line) => `    ${line}`)
  .join("\n")}
_out = _th_user(_input)
print(json.dumps(_out))
`;
  const stdout = execFileSync("python3", ["-c", wrapper], {
    input: JSON.stringify(input),
    encoding: "utf8"
  });
  const trimmed = stdout.trim();
  return trimmed ? JSON.parse(trimmed) : null;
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

  if (!fs.existsSync(binPath)) {
    const fullSrc = `fn main() {\n${rustMainBody}\n}\n`;
    fs.writeFileSync(srcPath, fullSrc, "utf8");
    execFileSync("rustc", ["-O", srcPath, "-o", binPath], {
      encoding: "utf8"
    });
  }

  return execFileSync(binPath, [], { encoding: "utf8" }).trim();
}
