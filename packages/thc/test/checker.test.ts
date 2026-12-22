import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { checkSource } from "../src/checker.js";
import { compileSource } from "../src/compiler.js";
import { generateKeyPair, signAstHash, verifyAstSignature } from "../src/provenance.js";

describe("TypeHuman Phase 1 checker", () => {
  it("accepts clean .th functions without legacy JS keywords", () => {
    const code = `
function add(a: number, b: number): number {
  return a + b;
}
`;
    const result = checkSource("clean.th", code);
    assert.equal(result.ok, true);
    assert.deepEqual(result.functions, ["add"]);
    assert.equal(result.astHash.length, 64);
  });

  it("rejects var, let, const, ===, null, and any", () => {
    const code = `
var a = 1;
let b = 2;
const c = 3;
function bad(x: any): boolean {
  return x === null;
}
`;
    const result = checkSource("bad.th", code);
    assert.equal(result.ok, false);
    const codes = result.diagnostics.map((d) => d.code);
    assert.ok(codes.includes("TH001"));
    assert.ok(codes.includes("TH002"));
    assert.ok(codes.includes("TH003"));
    assert.ok(codes.includes("TH004"));
    assert.ok(codes.includes("TH006"));
    assert.ok(codes.includes("TH007"));
  });
});

describe("TypeHuman compiler lowering", () => {
  it("infers const/let for bare assignments, strict ==, and none", () => {
    const code = `
x = 10;
y = 1;
y = y + 2;
isStrict = ("5" == (5 as unknown as string));
empty = none;
[x, y, isStrict, empty];
`;
    const compiled = compileSource("run.th", code);
    assert.equal(compiled.check.ok, true);
    assert.ok(compiled.jsCode.includes("const x = 10"));
    assert.ok(compiled.jsCode.includes("let y = 1"));
    assert.ok(compiled.jsCode.includes("==="));
    assert.ok(compiled.jsCode.includes("null"));

    const result = vm.runInNewContext(compiled.jsCode, {}) as unknown[];
    assert.deepEqual(Array.from(result), [10, 3, false, null]);
  });
});

describe("TypeHuman cryptographic provenance", () => {
  it("signs an AST hash and detects any code tampering", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "th-keys-"));
    const { privateKeyPath, publicKeyPath } = generateKeyPair(tmpDir);
    const priv = fs.readFileSync(privateKeyPath, "utf8");
    const pub = fs.readFileSync(publicKeyPath, "utf8");

    const original = checkSource("app.th", "x = 10;\n");
    const record = signAstHash("app.th", original.astHash, "yakkshit", priv, pub);

    const okCheck = verifyAstSignature(record, original.astHash);
    assert.equal(okCheck.valid, true);

    const tampered = checkSource("app.th", "x = 11;\n");
    const failCheck = verifyAstSignature(record, tampered.astHash);
    assert.equal(failCheck.valid, false);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});

describe("TypeHuman clean .th syntax", () => {
  it("parses allow { ... }, fn ... -> float, and print()", () => {
    const code = `
allow { net: false, fs: "./data" }

fn add(a: float, b: float) -> float {
  return a + b
}

total = add(2, 3)
total
`;
    const compiled = compileSource("clean-th.th", code);
    assert.equal(compiled.check.ok, true);
    assert.deepEqual(compiled.check.functions, ["add"]);
    assert.deepEqual(compiled.check.capabilities, {
      fs: "./data",
      net: false,
      exec: false
    });

    const out = vm.runInNewContext(compiled.jsCode, {});
    assert.equal(out, 5);

    // Changing allow permissions must invalidate the AST hash
    const escalated = checkSource(
      "clean-th.th",
      code.replace("net: false", "net: true")
    );
    assert.notEqual(escalated.astHash, compiled.check.astHash);
  });
});
