import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkSource } from "../src/checker.js";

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
