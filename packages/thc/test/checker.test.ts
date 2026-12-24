import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { checkSource } from "../src/checker.js";
import { compileSource, compileToTypeScriptModule } from "../src/compiler.js";
import { createGraph, createList, createQueue, createTree, createWebAndMcpRuntime } from "../src/stdlib.js";
import { dec } from "../src/decimal.js";
import { TH_MATH } from "../src/math.js";
import { createSandboxedOs, CapabilityError } from "../src/sandbox.js";
import { buildKnowledgeGraph } from "../src/graph.js";
import { extractProjectDeck, renderPlayHtml } from "../src/play.js";
import { registerAdapter, listAdapters } from "../src/adapters.js";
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

  it("rejects var, ===, null, and any while allowing let/const for existing TS code", () => {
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
    assert.ok(!codes.includes("TH002"));
    assert.ok(!codes.includes("TH003"));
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
  it("encrypts private key, rejects wrong passphrase, and blocks untrusted keys", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "th-keys-"));
    const { privateKeyPath, publicKeyPath, fingerprint } = generateKeyPair(
      tmpDir,
      "human-secret-123"
    );
    const priv = fs.readFileSync(privateKeyPath, "utf8");
    const pub = fs.readFileSync(publicKeyPath, "utf8");

    const original = checkSource("app.th", "x = 10;\n");

    // Wrong passphrase must fail
    assert.throws(() =>
      signAstHash("app.th", original.astHash, "yakkshit", priv, pub, "wrong-pass")
    );

    const record = signAstHash(
      "app.th",
      original.astHash,
      "yakkshit",
      priv,
      pub,
      "human-secret-123"
    );

    const trusted = new Set([fingerprint]);
    const okCheck = verifyAstSignature(record, original.astHash, trusted);
    assert.equal(okCheck.valid, true);

    // AI-generated throwaway key not in TRUSTED_KEYS.json must be rejected
    const rogueCheck = verifyAstSignature(
      record,
      original.astHash,
      new Set(["0000deadbeef"])
    );
    assert.equal(rogueCheck.valid, false);
    assert.ok(rogueCheck.reason.includes("UNTRUSTED_KEY"));

    const tampered = checkSource("app.th", "x = 11;\n");
    const failCheck = verifyAstSignature(record, tampered.astHash, trusted);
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

  it("supports Unicode math symbols (π, ∑, ∫, ∂, √, dot) without corrupting strings", () => {
    const code = `
fn circumference(r: float) -> float {
  return 2 * π * r
}
label = "π stays untouched in strings"
ok = (3 ≠ 4) && (3 ≤ 3) && (5 ≥ 4)
total = ∑([1, 2, 3, 4])
area = ∫((x: float) => x * x, 0, 3)
slope = ∂((x: float) => x * x, 3)
root = √(16)
v = dot([1, 2], [3, 4]);
[circumference(1), label, ok, total, Math.round(area), Math.round(slope), root, v];
`;
    const compiled = compileSource("symbols.th", code);
    assert.equal(compiled.check.ok, true);
    const out = vm.runInNewContext(compiled.jsCode, { Math, ...TH_MATH }) as unknown[];
    assert.equal(Math.round((out[0] as number) * 100) / 100, 6.28);
    assert.equal(out[1], "π stays untouched in strings");
    assert.equal(out[2], true);
    assert.equal(out[3], 10);
    assert.equal(out[4], 9);
    assert.equal(out[5], 6);
    assert.equal(out[6], 4);
    assert.equal(out[7], 11);

    // Edge cases: negative sqrt & vector dimension mismatch must fail loudly
    assert.throws(() => TH_MATH.sqrt(-1), RangeError);
    assert.throws(() => TH_MATH.dot([1, 2], [1, 2, 3]), RangeError);
  });
});

describe("TypeHuman Phase 2 decimal & OS sandbox", () => {
  it("computes exact base-10 decimal math without float drift", () => {
    const sum = dec("0.1").add("0.2");
    assert.equal(sum.eq("0.3"), true);
    assert.equal(sum.toString(), "0.3");
  });

  it("blocks unauthorized filesystem access via allow { fs } sandbox", () => {
    const lockedOs = createSandboxedOs({ fs: false, net: false, exec: false }, process.cwd());
    assert.throws(() => lockedOs.readText("README.md"), CapabilityError);

    const scopedOs = createSandboxedOs({ fs: "./examples", net: false, exec: false }, process.cwd());
    assert.throws(() => scopedOs.readText("../README.md"), CapabilityError);
  });
});

describe("TypeHuman Phase 3 Knowledge Graph", () => {
  it("extracts function, capability, and polyglot bridge nodes", () => {
    const code = `
allow { fs: false, net: false }
fn score(x: float) -> float {
  return py.run("return data['x'] * 2", { x })
}
`;
    const graph = buildKnowledgeGraph("score.th", code);
    assert.equal(graph.ok, true);
    const fnNode = graph.nodes.find((n) => n.kind === "function" && n.label === "score");
    assert.ok(fnNode);
    assert.equal(fnNode.meta?.estimatedTime, "O(1)");
    assert.equal(fnNode.meta?.estimatedSpace, "O(1)");
    assert.ok(graph.nodes.some((n) => n.kind === "bridge" && n.label === "py.run"));
    assert.ok(graph.edges.some((e) => e.from === "fn:score" && e.to === "bridge:py.run"));
  });

  it("supports registering custom language plugins and tracking them in Knowledge Graph", () => {
    registerAdapter({
      name: "lua",
      description: "Test Lua plugin",
      run: (code) => `lua:${code}`
    });
    assert.ok(listAdapters().some((a) => a.name === "lua"));
    assert.ok(listAdapters().some((a) => a.name === "go"));

    const g = buildKnowledgeGraph("plugin.th", `out = lua.run("print(1)");\n`);
    assert.ok(g.nodes.some((n) => n.kind === "bridge" && n.label === "lua.run"));
  });

  it("compiles built-in test blocks with assert()", () => {
    const code = `
fn double(x: int) -> int {
  return x * 2
}

test "double works" {
  assert(double(5) == 10, "should be 10")
}
`;
    const compiled = compileSource("spec.th", code);
    assert.equal(compiled.check.ok, true);
    let ran = 0;
    vm.runInNewContext(compiled.jsCode, {
      assert: (cond: boolean, msg?: string) => {
        if (!cond) throw new Error(msg);
      },
      __th_test: (_name: string, fn: () => void) => {
        fn();
        ran++;
      }
    });
    assert.equal(ran, 1);
  });

  it("supports Decimal.div(), glob fs arrays, line-preserving allow, and hardened vm", () => {
    // 1. Decimal.div & div-by-zero guard
    assert.equal(dec("10").div("4").eq("2.5"), true);
    assert.throws(() => dec("10").div("0"), RangeError);

    // 2. Glob fs array sandbox (cwd-independent)
    const tmpSandbox = fs.mkdtempSync(path.join(os.tmpdir(), "th-glob-"));
    fs.mkdirSync(path.join(tmpSandbox, "data"), { recursive: true });
    fs.writeFileSync(path.join(tmpSandbox, "data", "ok.csv"), "a,b\n1,2");
    fs.writeFileSync(path.join(tmpSandbox, "secret.txt"), "top-secret");

    const globOs = createSandboxedOs(
      { fs: ["./data/*.csv"], net: false, exec: false },
      tmpSandbox
    );
    assert.ok(globOs.readText("./data/ok.csv").includes("1,2"));
    assert.throws(() => globOs.readText("secret.txt"), CapabilityError);
    fs.rmSync(tmpSandbox, { recursive: true, force: true });

    // 3. Line-preserving allow { ... }
    const diag = checkSource("lines.th", "allow { fs: false }\n\nvar x = 1;\n");
    assert.equal(diag.ok, false);
    assert.equal(diag.diagnostics[0].line, 3);

    // 4. Hardened VM blocks dynamic code generation escape
    const ctx = vm.createContext({}, { codeGeneration: { strings: false, wasm: false } });
    assert.throws(() =>
      vm.runInContext(`({}).constructor.constructor("return 1")()`, ctx)
    );
  });

  it("emits exportable TypeScript modules for Next.js / Vite via --target=ts", () => {
    const res = compileToTypeScriptModule(
      "next_logic.th",
      `fn calc(x: float) -> float {\n  return x * 2\n}\n`
    );
    assert.equal(res.check.ok, true);
    assert.ok(res.tsCode.includes("export function calc(x: number): number"));
  });

  it("includes php adapter and resolves npm-style use package imports", () => {
    assert.ok(listAdapters().some((a) => a.name === "php"));

    const tmpProj = fs.mkdtempSync(path.join(os.tmpdir(), "th-pkg-"));
    const pkgDir = path.join(tmpProj, "node_modules", "my-th-math");
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(path.join(pkgDir, "th.json"), JSON.stringify({ main: "lib.th" }));
    fs.writeFileSync(pkgDir + "/lib.th", "fn triple(n: int) -> int {\n  return n * 3\n}\n");

    const mainPath = path.join(tmpProj, "main.th");
    const mainSrc = `use "my-th-math"\nout = triple(4);\nout;\n`;
    fs.writeFileSync(mainPath, mainSrc);

    const compiled = compileSource(mainPath, mainSrc);
    assert.equal(compiled.check.ok, true);
    assert.equal(vm.runInNewContext(compiled.jsCode, {}), 12);
    fs.rmSync(tmpProj, { recursive: true, force: true });
  });

  it("isolates namespaced imports (`use a from pkg`) and rejects duplicate aliases", () => {
    const tmpProj = fs.mkdtempSync(path.join(os.tmpdir(), "th-ns-"));
    const pkgA = path.join(tmpProj, "node_modules", "pkg-a");
    const pkgB = path.join(tmpProj, "node_modules", "pkg-b");
    fs.mkdirSync(pkgA, { recursive: true });
    fs.mkdirSync(pkgB, { recursive: true });
    fs.writeFileSync(path.join(pkgA, "index.th"), "fn helper() -> int {\n  return 10\n}\n");
    fs.writeFileSync(path.join(pkgB, "index.th"), "fn helper() -> int {\n  return 20\n}\n");

    const mainPath = path.join(tmpProj, "main.th");
    const mainSrc = `use a from "pkg-a"\nuse b from "pkg-b"\nout = a.helper() + b.helper();\nout;\n`;
    fs.writeFileSync(mainPath, mainSrc);

    const compiled = compileSource(mainPath, mainSrc);
    assert.equal(compiled.check.ok, true);
    assert.equal(vm.runInNewContext(compiled.jsCode, {}), 30);

    // Duplicate alias must fail loudly
    assert.throws(
      () => compileSource(mainPath, `use a from "pkg-a"\nuse a from "pkg-b"\n`),
      /Duplicate import alias "a"/
    );
    fs.rmSync(tmpProj, { recursive: true, force: true });
  });

  it("supports Queue, List, REST api.route, and MCP mcp.tool primitives", () => {
    const q = createQueue([10, 20]);
    q.enqueue(30);
    assert.equal(q.dequeue(), 10);
    assert.equal(q.size(), 2);

    const list = createList([1, 2, 3]);
    list.push(4);
    assert.deepEqual(list.filter((n) => n % 2 === 0), [2, 4]);

    const { api, mcp } = createWebAndMcpRuntime({ fs: false, net: false, exec: false });
    api.route("GET", "/ping", () => ({ ok: true }));
    assert.deepEqual(api.routes(), ["GET /ping"]);
    assert.throws(() => api.serve(4000), CapabilityError);

    mcp.tool("double", "Double a number", (args) => Number(args.x) * 2);
    assert.equal(mcp.call("double", { x: 7 }), 14);
  });

  it("supports optional semicolons everywhere (with or without ;)", () => {
    const withSemi = `allow { fs: false; net: false };\nfn inc(n: int) -> int {\n  return n + 1;\n};\nx = inc(5);\n`;
    const withoutSemi = `allow { fs: false, net: false }\nfn inc(n: int) -> int {\n  return n + 1\n}\nx = inc(5)\n`;
    const c1 = compileSource("semi.th", withSemi);
    const c2 = compileSource("nosemi.th", withoutSemi);
    assert.equal(c1.check.ok, true);
    assert.equal(c2.check.ok, true);
    assert.equal(c1.check.capabilities.fs, false);
    assert.equal(c1.check.capabilities.net, false);
  });

  it("rejects sparse arrays like [, 2, 3, 4] at compile time and runtime", () => {
    const res = checkSource("sparse.th", "total = ∑([, 2, 3, 4])\n");
    assert.equal(res.ok, false);
    assert.ok(res.diagnostics.some((d) => d.code === "TH008"));
    assert.throws(() => TH_MATH.sum([, 2, 3, 4] as number[]), /empty or non-numeric/i);
  });

  it("supports matrix.mul, add, transpose, identity, and det with dimension checks", () => {
    const a = [
      [1, 2],
      [3, 4]
    ];
    const b = [
      [5, 6],
      [7, 8]
    ];
    assert.deepEqual(TH_MATH.matrix.mul(a, b), [
      [19, 22],
      [43, 50]
    ]);
    assert.deepEqual(TH_MATH.matrix.transpose(a), [
      [1, 3],
      [2, 4]
    ]);
    assert.equal(TH_MATH.matrix.det(a), -2);
    assert.throws(() => TH_MATH.matrix.mul([[1, 2]], [[1, 2]]), /dimension mismatch/i);
  });

  it("supports natural a * b, a + b, a - b, and a · b operators on matrices and vectors", () => {
    const code = `
a = [[1, 2], [3, 4]]
b = [[5, 6], [7, 8]]
prod = a * b
sumM = a + b
scaled = 2 * a
v1 = [1, 2, 3]
v2 = [4, 5, 6]
vdot = v1 · v2
vsum = v1 + v2
out = [prod, sumM, scaled, vdot, vsum]
out
`;
    const compiled = compileSource("mat_ops.th", code);
    assert.equal(compiled.check.ok, true);
    const out = JSON.parse(
      JSON.stringify(vm.runInNewContext(compiled.jsCode, {}))
    ) as unknown[];
    assert.deepEqual(out[0], [
      [19, 22],
      [43, 50]
    ]);
    assert.deepEqual(out[1], [
      [6, 8],
      [10, 12]
    ]);
    assert.deepEqual(out[2], [
      [2, 4],
      [6, 8]
    ]);
    assert.equal(out[3], 32);
    assert.deepEqual(out[4], [5, 7, 9]);
  });

  it("supports OOP classes, inheritance, methods with fn, and callable matrix()", () => {
    const code = `
class Animal {
  name: str
  constructor(name: str) {
    this.name = name
  }
  fn speak() -> str {
    return this.name + " makes a sound"
  }
}

class Dog extends Animal {
  fn speak() -> str {
    return this.name + " barks!"
  }
}

dog = new Dog("Rex")
m1 = matrix([[1, 2], [3, 4]])
m2 = matrix([[5, 6], [7, 8]])
out = [dog.speak(), m1.mul(m2)]
out
`;
    const compiled = compileSource("oop.th", code);
    assert.equal(compiled.check.ok, true);
    const out = JSON.parse(
      JSON.stringify(vm.runInNewContext(compiled.jsCode, { ...TH_MATH }))
    ) as unknown[];
    assert.equal(out[0], "Rex barks!");
    assert.deepEqual(out[1], [
      [19, 22],
      [43, 50]
    ]);
  });

  it("includes R adapter and Tree / Graph data structures", () => {
    assert.ok(listAdapters().some((a) => a.name === "r"));

    const root = createTree("root");
    const left = root.addChild("left");
    root.addChild("right");
    left.addChild("leaf");
    assert.deepEqual(root.bfs(), ["root", "left", "right", "leaf"]);
    assert.deepEqual(root.dfs(), ["root", "left", "leaf", "right"]);

    const g = createGraph(false);
    g.addEdge("A", "B");
    g.addEdge("B", "C");
    assert.deepEqual(g.shortestPath("A", "C"), ["A", "B", "C"]);
  });

  it("connects function-to-function calls and file-to-file imports in Knowledge Graph", () => {
    const code = `
use helper from "./math_utils.th"
fn inner(x: int) -> int { return x + 1 }
fn outer(x: int) -> int { return inner(x) }
print(outer(5))
`;
    const kg = buildKnowledgeGraph("main.th", code);
    assert.ok(
      kg.edges.some(
        (e) => e.from === "file:main.th" && e.to === "file:./math_utils.th" && e.relation === "imports"
      )
    );
    assert.ok(
      kg.edges.some(
        (e) => e.from === "fn:outer" && e.to === "fn:inner" && e.relation === "calls"
      )
    );
    assert.ok(
      kg.edges.some(
        (e) => e.from === "file:main.th" && e.to === "fn:outer" && e.relation === "calls"
      )
    );
  });

  it("extracts project deck and renders th play Snake & Tetris arcade HTML", () => {
    const deck = extractProjectDeck(
      "demo.th",
      `allow { exec: true }\nfn score(x: int) -> int { return x * 2 }\nprint(py.run("return 1", {}))`
    );
    assert.ok(deck.functions.includes("score"));
    assert.ok(deck.bridges.includes("py.run"));
    const html = renderPlayHtml(deck);
    assert.ok(html.includes("TypeHuman Arcade"));
    assert.ok(html.includes("Snake"));
    assert.ok(html.includes("Tetris"));
    assert.ok(html.includes("Snakes &amp; Ladders"));
    assert.ok(html.includes("Polyglot Race"));
  });

  it("enforces requires() and ensures() Design-by-Contract primitives", () => {
    const { requires, ensures } = require("../src/stdlib.js");
    requires(2 + 2 === 4, "Math works");
    assert.throws(() => requires(false, "Must be positive"), /ContractError \[requires\]/);
    const val = ensures(10, (x: number) => x > 0, "Positive result");
    assert.equal(val, 10);
    assert.throws(() => ensures(-1, (x: number) => x > 0, "Positive result"), /ContractError \[ensures\]/);
  });

  it("supports py.call() and py.import() for direct Python library functions", { timeout: 20_000 }, () => {
    const { callPythonFunction, importPythonModule, buildAdapterBindings } = require("../src/adapters.js");
    assert.equal(callPythonFunction("math.factorial", [5], process.cwd()), 120);
    const pyMath = importPythonModule("math", process.cwd());
    assert.equal(pyMath.factorial(6), 720);

    const bindings = buildAdapterBindings({ exec: true, net: false }, process.cwd());
    for (const lang of ["py", "rust", "go", "php", "r", "c", "cpp", "dotnet"]) {
      assert.equal(typeof bindings[lang].run, "function");
      assert.equal(typeof bindings[lang].call, "function");
      assert.equal(typeof bindings[lang].import, "function");
    }
    assert.equal(bindings.c.call("math.h:sqrt", 16), 4);
    assert.equal(bindings.go.import("math").Sqrt(25), 5);
  });

  it("handles bare and explicit outer variables reassigned inside for/catch blocks", () => {
    const code = `
let explicitTotal = 0
bareTotal = 0
for (const x of [1, 2, 3, 4]) {
  explicitTotal = explicitTotal + x
  bareTotal = bareTotal + x
}
let caught = false
try {
  throw new Error("boom")
} catch (e) {
  caught = true
}
return { explicitTotal, bareTotal, caught }
`;
    const compiled = compileSource("loop_scope.th", code);
    assert.equal(compiled.check.ok, true);
    const res = vm.runInNewContext(`(() => { ${compiled.jsCode} })()`, {}) as {
      explicitTotal: number;
      bareTotal: number;
      caught: boolean;
    };
    assert.equal(res.explicitTotal, 10);
    assert.equal(res.bareTotal, 10);
    assert.equal(res.caught, true);
  });

  it("enforces per-function needs() capability declarations at compile time, runtime, and in Knowledge Graph", () => {
    const { createNeedsRuntime } = require("../src/stdlib.js");
    const bad = checkSource(
      "needs_fail.th",
      `allow { net: false }\nfn fetchUser() {\n  needs("net")\n}\n`
    );
    assert.equal(bad.ok, false);
    assert.ok(bad.diagnostics.some((d) => d.code === "TH020"));

    const goodCode = `allow { net: true }\nfn fetchUser() {\n  needs("net")\n}\n`;
    const good = checkSource("needs_ok.th", goodCode);
    assert.equal(good.ok, true);

    const kg = buildKnowledgeGraph("needs_ok.th", goodCode);
    assert.ok(
      kg.edges.some(
        (e) => e.from === "fn:fetchUser" && e.to === "cap:manifest" && e.relation === "enforces"
      )
    );

    const runtimeNeeds = createNeedsRuntime({ fs: false, net: true, exec: false });
    runtimeNeeds("net");
    assert.throws(() => runtimeNeeds("fs"), /CapabilityError/);
  });

  it("supports bounded table() (e.g. row 255 slice), bounded trace(), memo(), stop(), and time()", () => {
    const { formatTable, createTracer, memo, stop, time } = require("../src/stdlib.js");
    const bigRows = Array.from({ length: 1000 }, (_, i) => ({
      id: `u_${i + 1}`,
      score: i * 10
    }));
    const lines: string[] = [];
    const tbl = formatTable(bigRows, { offset: 254, limit: 3, columns: ["id", "score"] }, (l: string) =>
      lines.push(l)
    );
    assert.ok(tbl.includes("255"));
    assert.ok(tbl.includes("u_255"));
    assert.ok(tbl.includes("Showing rows 255–257 of 1000"));
    assert.ok(formatTable([], {}, () => {}).includes("empty table"));

    const traceLines: string[] = [];
    const tr = createTracer(true, 15, (l: string) => traceLines.push(l));
    for (let i = 0; i < 100; i++) tr("step", i);
    assert.equal(traceLines.length, 16); // 15 steps + 1 cap notice

    const fastFib = memo((n: number): number => (n <= 1 ? n : fastFib(n - 1) + fastFib(n - 2)));
    assert.equal(fastFib(35), 9227465);

    assert.throws(() => stop("Halted cleanly"), /Halted cleanly/);
    const timed = time("sum", () => 1 + 2, () => {});
    assert.equal(timed, 3);
  });

  it("supports watch() threshold triggers, BTree() visual rendering, parallel(), and TH022 data-race checks", async () => {
    const { createWatch, createBTree, runParallel } = require("../src/stdlib.js");

    let triggered = false;
    const bal = createWatch(10, (v: number) => {
      if (v < 5) triggered = true;
    });
    bal.set(7);
    assert.equal(triggered, false);
    bal.set(3);
    assert.equal(triggered, true);

    const bt = createBTree(2);
    for (const k of [10, 20, 5, 6, 12, 30, 7, 17]) bt.insert(k);
    assert.equal(bt.search(12), true);
    assert.equal(bt.search(99), false);
    assert.deepEqual(bt.inOrder(), [5, 6, 7, 10, 12, 17, 20, 30]);
    assert.ok(bt.render().includes("["));

    const par = await runParallel([() => 2 + 3, () => 4 * 5]);
    assert.deepEqual(par, [5, 20]);

    const race = checkSource(
      "race.th",
      `parallel([() => { a = 1 + 2 }, () => { b = a + 3 }])`
    );
    assert.equal(race.ok, false);
    assert.ok(race.diagnostics.some((d) => d.code === "TH022"));
  });

  it("supports Graph.render(), Tree.render(), inspectWeights(), and TH023 Python def hint", () => {
    const { inspectWeights } = require("../src/stdlib.js");
    const t = createTree("root");
    t.addChild("left");
    t.addChild("right");
    assert.ok(t.render().includes("└── root"));
    assert.ok(t.render().includes("├── left"));

    const g = createGraph(true);
    g.addEdge("A", "B");
    assert.ok(g.render().includes("[A] ──▶ B"));

    const report = inspectWeights([0.5754, 0.0002, -0.31], ["trend_slope", "noise", "bias"], 0.01);
    assert.equal(report.deadCount, 1);
    assert.deepEqual(report.deadIndices, [1]);
    assert.equal(report.topInfluential[0].label, "trend_slope");

    const pyHint = checkSource("py_style.th", `def greet(x):\n  return x\n`);
    assert.equal(pyHint.ok, false);
    assert.ok(pyHint.diagnostics.some((d) => d.code === "TH023"));
  });

  it("supports or stop(), 1..5 ranges, and repeat N times syntax", () => {
    const { stop } = require("../src/stdlib.js");
    const code = `
sumRange = 0
for (const i of 1..5) {
  sumRange = sumRange + i
}
count = 0
repeat 3 times {
  count = count + 1
}
val = none or stop("Missing value")
`;
    const compiled = compileSource("sugar.th", code);
    assert.equal(compiled.check.ok, true);
    assert.throws(
      () => vm.runInNewContext(compiled.jsCode, { stop }),
      /Missing value/
    );
    const okCode = `
let sumRange = 0
for (const i of 1..5) {
  sumRange = sumRange + i
}
let count = 0
repeat 3 times {
  count = count + 1
}
return { sumRange, count }
`;
    const okCompiled = compileSource("sugar_ok.th", okCode);
    const res = vm.runInNewContext(`(() => { ${okCompiled.jsCode} })()`, {}) as {
      sumRange: number;
      count: number;
    };
    assert.equal(res.sumRange, 15);
    assert.equal(res.count, 3);
  });

  it("supports p -> target visual pointers, |> pipe, unless, when(), and injection-safe db.query()", () => {
    const { createPointer, whenMatch, createDbRuntime } = require("../src/stdlib.js");
    const code = `
fn dbl(x: int) -> int { return x * 2 }
fn addOne(x: int) -> int { return x + 1 }
user = { name: "Yakkshit" }
p -> user
piped = 5 |> dbl |> addOne
let blocked = false
unless false {
  blocked = true
}
statusLabel = when(200, [[200, "ok"], [404, "missing"]], "error")
q = db.query("SELECT * FROM users WHERE id = ?", [42])
return { ptrTarget: p.target, ptrName: p.value.name, piped, blocked, statusLabel, q }
`;
    const compiled = compileSource("pending_done.th", code);
    assert.equal(compiled.check.ok, true);
    const out = vm.runInNewContext(`(() => { ${compiled.jsCode} })()`, {
      __th_ptr: createPointer,
      when: whenMatch,
      db: createDbRuntime()
    }) as {
      ptrTarget: string;
      ptrName: string;
      piped: number;
      blocked: boolean;
      statusLabel: string;
      q: { sql: string; params: unknown[]; parameterized: boolean };
    };
    assert.equal(out.ptrTarget, "user");
    assert.equal(out.ptrName, "Yakkshit");
    assert.equal(out.piped, 11);
    assert.equal(out.blocked, true);
    assert.equal(out.statusLabel, "ok");
    assert.equal(out.q.parameterized, true);
    assert.deepEqual(out.q.params, [42]);

    assert.throws(
      () => createDbRuntime().query("SELECT * FROM users WHERE id = ${id}", []),
      /SQL_INJECTION/
    );

    const kg = buildKnowledgeGraph("ptr.th", `user = { a: 1 }\np -> user\n`);
    assert.ok(
      kg.edges.some((e) => e.from === "var:p" && e.to === "var:user" && e.relation === "points_to")
    );
  });

  it("registers native Zig adapter (zig.run, zig.call, zig.import) with exec capability gate", () => {
    const { buildAdapterBindings } = require("../src/adapters.js");
    assert.ok(listAdapters().some((a) => a.name === "zig"));
    const blocked = buildAdapterBindings({ exec: false, net: false }, process.cwd());
    assert.throws(() => blocked.zig.run(`const std = @import("std");`), /CapabilityError/);
    const enabled = buildAdapterBindings({ exec: true, net: false }, process.cwd());
    assert.equal(typeof enabled.zig.run, "function");
    assert.equal(typeof enabled.zig.call, "function");
    assert.equal(typeof enabled.zig.import, "function");
  });

  it("optimizes ∑(a..b) to O(1) closed-form arithmetic and runs loops in local JIT scope", () => {
    const { executeThSnippet } = require("../src/studio.js");
    const res = executeThSnippet(
      `allow { fs: false, net: false }\nprint(∑(1..1000000))\n`,
      "perf_range.th"
    );
    assert.equal(res.ok, true);
    assert.deepEqual(res.stdout, ["500000500000"]);
  });

  it("executes numeric c.call() via in-process FFI fast path with sub-millisecond reuse", () => {
    const { buildAdapterBindings } = require("../src/adapters.js");
    const bindings = buildAdapterBindings({ exec: true, net: false }, process.cwd());
    assert.equal(bindings.c.call("math.h:sqrt", 16), 4);
    const t0 = performance.now();
    const res = bindings.c.call("math.h:sqrt", 81);
    const elapsedMs = performance.now() - t0;
    assert.equal(res, 9);
    assert.ok(elapsedMs < 5, `Expected FFI reuse < 5ms, got ${elapsedMs}ms`);
  });

  it("supports React/TSX component build and XSS-safe Tailwind ui helpers", () => {
    const { compileToTsxComponent } = require("../src/compiler.js");
    const { executeThSnippet } = require("../src/studio.js");
    const built = compileToTsxComponent("hello_widget.th", `fn double(n: int) -> int { return n * 2 }`);
    assert.equal(built.check.ok, true);
    assert.ok(built.tsCode.includes("export default function HelloWidget()"));

    const uiRes = executeThSnippet(
      `allow { fs: false, net: false }\nhtml = ui.page("Test <App>", ui.card("Title", "<script>alert(1)</script>"))\nprint(html)\n`,
      "ui_test.th"
    );
    assert.equal(uiRes.ok, true);
    assert.ok(uiRes.stdout[0].includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(uiRes.stdout[0].includes("cdn.tailwindcss.com"));
  });

  it("resolves native .typehuman/pkgs/ packages before node_modules without postinstall scripts", () => {
    const os = require("node:os");
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "th-pkg-test-"));
    try {
      const pkgDir = path.join(tmpDir, ".typehuman", "pkgs", "@typehuman", "sample");
      fs.mkdirSync(pkgDir, { recursive: true });
      fs.writeFileSync(
        path.join(pkgDir, "th.json"),
        JSON.stringify({ name: "@typehuman/sample", version: "1.0.0", main: "index.th" })
      );
      fs.writeFileSync(
        path.join(pkgDir, "index.th"),
        `fn triple(n: int) -> int { return n * 3 }\n`
      );
      const entry = path.join(tmpDir, "app.th");
      const src = `allow { fs: false, net: false }\nuse sample from "@typehuman/sample"\nprint(sample.triple(7))\n`;
      const compiled = compileSource(entry, src);
      assert.equal(compiled.check.ok, true);
      assert.ok(compiled.tsCode.includes("sample"));
      assert.ok(compiled.tsCode.includes("triple"));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("blocks duplicate clone packages and conflicting versions in th add (Play Store style)", () => {
    const { execFileSync } = require("node:child_process");
    const os = require("node:os");
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "th-dup-test-"));
    const cliEntry = path.resolve(__dirname, "../src/cli.js");
    try {
      const pkgA = path.join(tmpDir, "pkg-a");
      const pkgB = path.join(tmpDir, "pkg-b");
      fs.mkdirSync(pkgA, { recursive: true });
      fs.mkdirSync(pkgB, { recursive: true });
      const code = `fn ping() -> str { return "pong" }\n`;
      fs.writeFileSync(path.join(pkgA, "th.json"), JSON.stringify({ name: "@cedz/alpha", version: "1.0.0", main: "index.th" }));
      fs.writeFileSync(path.join(pkgA, "index.th"), code);
      fs.writeFileSync(path.join(pkgB, "th.json"), JSON.stringify({ name: "@cedz/beta", version: "1.0.0", main: "index.th" }));
      fs.writeFileSync(path.join(pkgB, "index.th"), code);

      execFileSync(process.execPath, [cliEntry, "add", pkgA], { cwd: tmpDir, encoding: "utf8" });
      const sameOut = execFileSync(process.execPath, [cliEntry, "add", pkgA], { cwd: tmpDir, encoding: "utf8" });
      assert.ok(sameOut.includes("Already installed"));

      assert.throws(
        () => execFileSync(process.execPath, [cliEntry, "add", pkgB], { cwd: tmpDir, encoding: "utf8", stdio: "pipe" }),
        /DuplicatePackageError/
      );

      const pkgCalcPlus = path.join(tmpDir, "pkg-calc-plus");
      fs.mkdirSync(pkgCalcPlus, { recursive: true });
      fs.writeFileSync(
        path.join(pkgCalcPlus, "th.json"),
        JSON.stringify({ name: "@cedz/calc-plus", version: "1.0.0", main: "index.th", license: "MIT" })
      );
      fs.writeFileSync(
        path.join(pkgCalcPlus, "index.th"),
        `${code}\nfn extra(n: int) -> int { return n + 1 }\n`
      );
      assert.throws(
        () => execFileSync(process.execPath, [cliEntry, "add", pkgCalcPlus], { cwd: tmpDir, encoding: "utf8", stdio: "pipe" }),
        /DuplicateFunctionError/
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("emits Next.js App Router API route handlers via --target=nextjs-api", () => {
    const { compileToNextApiRoute } = require("../src/compiler.js");
    const built = compileToNextApiRoute("quote.th", `fn quote(qty: int) -> int { return qty * 25 }`);
    assert.equal(built.check.ok, true);
    assert.ok(built.tsCode.includes("export async function GET()"));
    assert.ok(built.tsCode.includes("export async function POST(req: Request)"));
    assert.ok(built.tsCode.includes("export function quote"));
  });

  it("compiles .thx components (TypeHuman + JSX) to React .tsx", () => {
    const { compileThxComponent } = require("../src/compiler.js");
    const built = compileThxComponent(
      "HeroCard.thx",
      `allow { fs: false, net: false }\nfn HeroCard(title: str) {\n  return <section className="p-6">{title}</section>\n}`
    );
    assert.equal(built.check.ok, true);
    assert.ok(built.tsCode.includes('"use client";'));
    assert.ok(built.tsCode.includes("export function HeroCard(title: string)"));
    assert.ok(built.tsCode.includes('<section className="p-6">{title}</section>'));
  });

  it("installs compact AI SKILL.md via th skill init", () => {
    const { execFileSync } = require("node:child_process");
    const os = require("node:os");
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "th-skill-test-"));
    const cliEntry = path.resolve(__dirname, "../src/cli.js");
    try {
      const out = execFileSync(process.execPath, [cliEntry, "skill", "init"], {
        cwd: tmpDir,
        encoding: "utf8"
      });
      assert.ok(out.includes(".agents/skills/typehuman/SKILL.md"));
      const skillPath = path.join(tmpDir, ".agents", "skills", "typehuman", "SKILL.md");
      assert.equal(fs.existsSync(skillPath), true);
      const stat = fs.statSync(skillPath);
      assert.ok(stat.size < 4096, `Expected compact < 4KB skill, got ${stat.size} bytes`);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("scaffolds and validates a .th package via th pkg init and th pkg check", () => {
    const { execFileSync } = require("node:child_process");
    const os = require("node:os");
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "th-pkg-cli-test-"));
    const cliEntry = path.resolve(__dirname, "../src/cli.js");
    try {
      const initOut = execFileSync(process.execPath, [cliEntry, "pkg", "init", "my-math-pkg"], {
        cwd: tmpDir,
        encoding: "utf8"
      });
      assert.ok(initOut.includes("Scaffolded .th package"));
      const pkgDir = path.join(tmpDir, "my-math-pkg");
      assert.equal(fs.existsSync(path.join(pkgDir, "th.json")), true);
      assert.equal(fs.existsSync(path.join(pkgDir, "index.th")), true);
      assert.equal(fs.existsSync(path.join(pkgDir, "test.th")), true);

      const checkOut = execFileSync(process.execPath, [cliEntry, "pkg", "check", pkgDir], {
        cwd: tmpDir,
        encoding: "utf8"
      });
      assert.ok(checkOut.includes("Package: my-math-pkg@0.1.0 (MIT)"));
      assert.ok(checkOut.includes("Package check passed."));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("prints per-version release notes via th releases", () => {
    const { execFileSync } = require("node:child_process");
    const cliEntry = path.resolve(__dirname, "../src/cli.js");
    const out = execFileSync(process.execPath, [cliEntry, "releases", "v0.6.8"], {
      encoding: "utf8"
    });
    assert.ok(out.includes("## [v0.6.8]"));
    assert.ok(out.includes("th skill init"));
  });

  it("supports --out-dir= on th build to keep compiled .tsx separate from .thx sources", () => {
    const { execFileSync } = require("node:child_process");
    const os = require("node:os");
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "th-outdir-test-"));
    const cliEntry = path.resolve(__dirname, "../src/cli.js");
    try {
      const compDir = path.join(tmpDir, "src", "components");
      fs.mkdirSync(compDir, { recursive: true });
      const thxPath = path.join(compDir, "Badge.thx");
      fs.writeFileSync(thxPath, `allow { fs: false, net: false }\nfn Badge() { return <span>ok</span> }\n`);
      execFileSync(process.execPath, [cliEntry, "build", thxPath, "--out-dir=src/generated"], {
        cwd: tmpDir,
        encoding: "utf8"
      });
      assert.equal(fs.existsSync(path.join(tmpDir, "src", "generated", "Badge.tsx")), true);
      assert.equal(fs.existsSync(path.join(compDir, "Badge.tsx")), false);

      const apiPath = path.join(tmpDir, "quote.th");
      fs.writeFileSync(apiPath, `allow { fs: false, net: false }\nfn ping() -> str { return "ok" }\n`);
      execFileSync(process.execPath, [cliEntry, "build", apiPath, "--target=nextjs-api"], {
        cwd: tmpDir,
        encoding: "utf8"
      });
      assert.equal(fs.existsSync(path.join(tmpDir, "route.ts")), true);

      execFileSync(process.execPath, [cliEntry, "build", apiPath, "--out-file=custom/quote.ts"], {
        cwd: tmpDir,
        encoding: "utf8"
      });
      assert.equal(fs.existsSync(path.join(tmpDir, "custom", "quote.ts")), true);

      const { compileToTsxComponent } = require("../src/compiler.js");
      const card = compileToTsxComponent("MyCard.thx", `fn hi() -> str { return "hi" }`);
      assert.ok(card.tsCode.includes("export default function MyCard()"));

      const { runC } = require("../src/adapters.js");
      const cOut = runC(`printf("ok");`, tmpDir);
      assert.equal(cOut, "ok");
      const cCacheFiles = fs.readdirSync(path.join(tmpDir, ".th-cache", "c"));
      assert.equal(cCacheFiles.some((f: string) => f.endsWith(".c")), false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
