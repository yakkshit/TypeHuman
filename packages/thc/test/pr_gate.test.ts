import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkSource } from "../src/checker.js";
import { buildKnowledgeGraph } from "../src/graph.js";
import { generateKeyPair, signAstHash, verifyAstSignature } from "../src/provenance.js";

describe("PR Merge-Gate Verification", () => {
  it("approves clean, valid .th code for merge", () => {
    const code = `
allow { fs: false, net: false }
fn square(x: int) -> int {
  return x * x
}
`;
    const check = checkSource("pr_ok.th", code);
    const graph = buildKnowledgeGraph("pr_ok.th", code);
    assert.equal(check.ok, true);
    assert.equal(graph.ok, true);
    assert.equal(check.diagnostics.length, 0);
  });

  it("blocks PRs introducing legacy JS/PHP traps (var, ===, null, any)", () => {
    const badCode = `
var leaked = 1;
fn unsafe(x: any) -> bool {
  return x === null;
}
`;
    const check = checkSource("pr_bad.th", badCode);
    assert.equal(check.ok, false);
    assert.ok(check.diagnostics.length >= 4);
  });

  it("blocks PRs when signed .th code is tampered or signed by an untrusted key", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "th-pr-gate-"));
    const { privateKeyPath, publicKeyPath, fingerprint } = generateKeyPair(
      tmpDir,
      "pr-gate-passphrase"
    );
    const priv = fs.readFileSync(privateKeyPath, "utf8");
    const pub = fs.readFileSync(publicKeyPath, "utf8");

    const original = checkSource("pr_signed.th", "x = 10;\n");
    const sig = signAstHash(
      "pr_signed.th",
      original.astHash,
      "reviewer",
      priv,
      pub,
      "pr-gate-passphrase"
    );

    const trusted = new Set([fingerprint]);
    assert.equal(verifyAstSignature(sig, original.astHash, trusted).valid, true);

    // 1-char tamper in PR must fail merge gate
    const modified = checkSource("pr_signed.th", "x = 99;\n");
    assert.equal(verifyAstSignature(sig, modified.astHash, trusted).valid, false);

    // Untrusted key must fail merge gate
    assert.equal(
      verifyAstSignature(sig, original.astHash, new Set(["rogue-key"])).valid,
      false
    );

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
