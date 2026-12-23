import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import vm from "node:vm";
import { callPythonFunction, importPythonModule, listAdapters, requirePythonPackages } from "./adapters.js";
import { checkSource } from "./checker.js";
import { compileSource, compileToTsxComponent, compileToTypeScriptModule } from "./compiler.js";
import { dec, Decimal } from "./decimal.js";
import { buildKnowledgeGraph, KnowledgeGraph } from "./graph.js";
import { TH_MATH } from "./math.js";
import { createSandboxedOs } from "./sandbox.js";
import {
  createGraph,
  createJsonRuntime,
  createList,
  createQueue,
  createRestClient,
  createTree,
  createWebAndMcpRuntime,
  ensures,
  requires
} from "./stdlib.js";
import {
  createCanaryToken,
  inspectCanary,
  createMathChallenge,
  verifyMathChallenge
} from "@typehuman/honeypot";

export interface ExecResult {
  ok: boolean;
  stdout: string[];
  errors: string[];
  graph?: KnowledgeGraph;
  graphSummary?: string;
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

export function formatFriendlyRuntimeError(
  source: string,
  fileName: string,
  err: unknown,
  lineOffset = 0
): string {
  const e = err instanceof Error ? err : new Error(String(err));
  const escapedFile = fileName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const fileLineMatch = e.stack?.match(new RegExp(`${escapedFile}:(\\d+):\\d+`));
  const lineNo = fileLineMatch ? Math.max(1, Number(fileLineMatch[1]) - lineOffset) : null;
  const lines = source.split("\n");
  const srcLine = lineNo && lineNo <= lines.length ? lines[lineNo - 1] : null;

  let hint = "";
  const refMatch = e.message.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+is not defined$/);
  if (refMatch) {
    const missing = refMatch[1];
    const candidates = Array.from(
      new Set(
        Array.from(source.matchAll(/\b([A-Za-z_][A-Za-z0-9_]{1,})\b/g))
          .map((m) => m[1])
          .filter((w) => w !== missing)
      )
    );
    let best: string | null = null;
    let bestDist = 3;
    for (const c of candidates) {
      const d = editDistance(missing.toLowerCase(), c.toLowerCase());
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    if (best) hint = `\n  Did you mean "${best}"?`;
  }

  const loc = lineNo ? `${fileName}:${lineNo}` : fileName;
  const snippet = srcLine !== null ? `\n  ${lineNo} | ${srcLine}` : "";
  return `${loc} — ${e.name}: ${e.message}${snippet}${hint}`;
}

export function executeThSnippet(source: string, fileName = "main.th"): ExecResult {
  const stdout: string[] = [];
  const errors: string[] = [];
  const cwd = process.env.INIT_CWD || process.cwd();
  const virtualPath = path.join(cwd, fileName);

  const check = checkSource(virtualPath, source);
  const graph = buildKnowledgeGraph(virtualPath, source);
  if (!check.ok) {
    return {
      ok: false,
      stdout,
      graph,
      errors: check.diagnostics.map((d) => `${fileName}:${d.line}:${d.column} [${d.code}] ${d.message}`)
    };
  }

  let compiled;
  try {
    compiled = compileSource(virtualPath, source);
  } catch (err) {
    return {
      ok: false,
      stdout,
      graph,
      errors: [err instanceof Error ? err.message : String(err)]
    };
  }

  const perms = compiled.check.capabilities ?? { fs: false, net: false, exec: false };
  const osSandbox = createSandboxedOs(perms, cwd);
  const adapterBindings: Record<string, { run: (code: string, input?: unknown) => unknown; require?: (pkgs: string | string[]) => unknown }> = {};
  for (const adapter of listAdapters()) {
    adapterBindings[adapter.name] = {
      run: (code: string, input: unknown = {}) => {
        if (!perms.exec) {
          throw new Error(
            `Polyglot bridge \`${adapter.name}.run()\` is disabled. Add \`allow { exec: true }\` to permit it.`
          );
        }
        return adapter.run(code, input, { cacheRoot: cwd });
      },
      ...(adapter.name === "py"
        ? {
            require: (pkgs: string | string[]) => {
              if (!perms.exec || !perms.net) {
                throw new Error("py.require() needs `allow { exec: true, net: true }`.");
              }
              return requirePythonPackages(pkgs, cwd);
            },
            call: (targetFn: string, ...fnArgs: unknown[]) => {
              if (!perms.exec) throw new Error("py.call() needs `allow { exec: true }`.");
              return callPythonFunction(targetFn, fnArgs, cwd);
            },
            import: (modName: string) => {
              if (!perms.exec) throw new Error("py.import() needs `allow { exec: true }`.");
              return importPythonModule(modName, cwd);
            }
          }
        : {})
    };
  }

  const context = vm.createContext(
    {
      console: {
        log: (...vals: unknown[]) => {
          stdout.push(vals.map((v) => (typeof v === "object" ? JSON.stringify(v) : String(v))).join(" "));
        }
      },
      print: (...vals: unknown[]) => {
        stdout.push(vals.map((v) => (typeof v === "object" ? JSON.stringify(v) : String(v))).join(" "));
      },
      input: (promptText = "") => {
        throw new Error(`input(${JSON.stringify(promptText)}) requires Terminal CLI. Run: th ${fileName}`);
      },
      assert: (cond: unknown, message = "Assertion failed") => {
        if (!cond) throw new Error(message);
      },
      requires,
      ensures,
      __th_test: () => {},
      ...TH_MATH,
      Decimal,
      dec,
      List: createList,
      Queue: createQueue,
      Tree: createTree,
      Graph: createGraph,
      ...createWebAndMcpRuntime(perms),
      rest: createRestClient(perms),
      json: createJsonRuntime(),
      trap: {
        canary: createCanaryToken,
        inspect: inspectCanary,
        challenge: createMathChallenge,
        verify: verifyMathChallenge
      },
      os: osSandbox,
      ...adapterBindings
    },
    { codeGeneration: { strings: false, wasm: false } }
  );

  try {
    const out = vm.runInContext(compiled.jsCode, context, { filename: fileName, timeout: 5000 });
    if (out !== undefined && stdout.length === 0) {
      stdout.push(typeof out === "object" ? JSON.stringify(out) : String(out));
    }
  } catch (err) {
    const hasPrelude = compiled.jsCode.startsWith("const __th_add=");
    errors.push(formatFriendlyRuntimeError(source, fileName, err, hasPrelude ? 3 : 0));
  }

  return {
    ok: errors.length === 0,
    stdout,
    errors,
    graph,
    graphSummary: `${graph.nodes.length} nodes | fs=${JSON.stringify(graph.capabilities.fs)} net=${graph.capabilities.net} exec=${graph.capabilities.exec}`
  };
}

export function runRepl(version: string): void {
  console.log(`TypeHuman (.th) Terminal Playground v${version}`);
  console.log(`Type .th code to run, or :help, :clear, :exit\n`);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "th> "
  });

  rl.prompt();

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (trimmed === ":exit" || trimmed === ":quit") {
      rl.close();
      return;
    }
    if (trimmed === ":clear") {
      console.clear();
      rl.prompt();
      return;
    }
    if (trimmed === ":help") {
      console.log("Commands: :help, :clear, :exit");
      console.log("Tip: Try `a = [[1,2],[3,4]]; b = [[5,6],[7,8]]; print(a * b)`");
      rl.prompt();
      return;
    }
    if (!trimmed) {
      rl.prompt();
      return;
    }

    const res = executeThSnippet(line, "repl.th");
    if (res.ok) {
      for (const out of res.stdout) console.log(out);
    } else {
      for (const err of res.errors) console.error(err);
    }
    rl.prompt();
  });

  rl.on("close", () => {
    console.log("\nBye.");
    process.exit(0);
  });
}

const IDE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>TypeHuman Studio (.th)</title>
<style>
  :root {
    color-scheme: dark;
    --bg: #0b0b0e; --panel: #121216; --card: #18181d; --border: #27272f;
    --fg: #fafafa; --muted: #a1a1aa; --acc: #fafafa; --acc-fg: #09090b;
    --ok: #4ade80; --err: #f87171; --blue: #60a5fa; --amber: #fbbf24;
  }
  * { box-sizing: border-box; }
  body { margin:0; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; background:var(--bg); color:var(--fg); display:flex; flex-direction:column; height:100vh; overflow:hidden; }
  header { display:flex; align-items:center; justify-content:space-between; padding:10px 16px; border-bottom:1px solid var(--border); background:var(--panel); gap:12px; }
  .brand { display:flex; align-items:center; gap:10px; font-weight:600; font-size:13px; }
  .badge { background:#09090b; border:1px solid #3f3f46; border-radius:7px; padding:3px 7px; font-family:ui-monospace,monospace; font-weight:700; font-size:12px; }
  .actions { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
  button { cursor:pointer; border-radius:7px; border:1px solid var(--border); background:var(--card); color:var(--fg); padding:6px 12px; font-size:12px; font-weight:500; transition:opacity .15s, background .15s; }
  button:hover { background:#23232b; }
  button.primary { background:var(--acc); color:var(--acc-fg); border-color:var(--acc); font-weight:600; }
  button.primary:hover { opacity:0.9; background:var(--acc); }
  .syms { display:flex; gap:6px; padding:7px 16px; border-bottom:1px solid var(--border); background:#101014; flex-wrap:wrap; align-items:center; }
  .syms span { font-size:11px; color:var(--muted); margin-right:2px; font-family:ui-monospace,monospace; }
  .syms button { padding:3px 8px; font-family:ui-monospace,monospace; font-size:11px; }
  .workspace { flex:1; display:grid; grid-template-columns:230px 1fr 44%; min-height:0; }
  @media (max-width:960px) { .workspace { grid-template-columns:1fr; grid-template-rows:160px 1fr 1fr; } }
  .sidebar { border-right:1px solid var(--border); background:var(--panel); display:flex; flex-direction:column; overflow-y:auto; padding:10px; gap:14px; }
  .sec-title { font-size:10px; text-transform:uppercase; letter-spacing:0.08em; color:var(--muted); font-weight:600; padding:0 6px; margin-bottom:4px; }
  .list-btn { width:100%; text-align:left; background:transparent; border:1px solid transparent; padding:6px 8px; font-size:12px; color:var(--muted); border-radius:6px; display:flex; justify-content:space-between; align-items:center; }
  .list-btn:hover, .list-btn.active { background:var(--card); color:var(--fg); border-color:var(--border); }
  .editor-wrap { display:flex; flex-direction:column; min-height:0; border-right:1px solid var(--border); }
  .pane-head { display:flex; justify-content:space-between; align-items:center; padding:7px 12px; border-bottom:1px solid var(--border); background:#141418; font-size:11px; font-family:ui-monospace,monospace; color:var(--muted); }
  .editor-body { flex:1; display:flex; min-height:0; position:relative; }
  .gutter { width:42px; padding:14px 6px; background:#0e0e12; border-right:1px solid var(--border); color:#52525b; font-family:ui-monospace,monospace; font-size:12px; line-height:1.6; text-align:right; user-select:none; overflow:hidden; }
  textarea { flex:1; border:0; outline:0; resize:none; padding:14px; background:var(--bg); color:var(--fg); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; line-height:1.6; tab-size:2; }
  .right-pane { display:flex; flex-direction:column; min-height:0; background:var(--panel); }
  .tabs { display:flex; border-bottom:1px solid var(--border); background:#141418; padding:0 8px; gap:4px; }
  .tab { border:0; background:transparent; color:var(--muted); padding:9px 12px; font-size:12px; border-bottom:2px solid transparent; border-radius:0; }
  .tab.active { color:var(--fg); border-bottom-color:var(--fg); font-weight:600; }
  .tab-panel { flex:1; display:none; flex-direction:column; min-height:0; overflow:auto; }
  .tab-panel.active { display:flex; }
  .term-out { flex:1; margin:0; padding:14px; font-family:ui-monospace,monospace; font-size:12.5px; line-height:1.55; white-space:pre-wrap; overflow:auto; background:var(--bg); }
  .term-in { display:flex; gap:8px; padding:8px 12px; border-top:1px solid var(--border); background:#101014; align-items:center; }
  .term-in span { font-family:ui-monospace,monospace; font-size:12px; color:var(--ok); }
  .term-in input { flex:1; background:var(--bg); border:1px solid var(--border); border-radius:6px; padding:6px 10px; color:var(--fg); font-family:ui-monospace,monospace; font-size:12px; outline:none; }
  .ok { color:var(--ok); } .err { color:var(--err); } .muted { color:var(--muted); }
  .card { border:1px solid var(--border); background:var(--card); border-radius:10px; padding:12px; margin:12px; font-size:12px; }
  .pkg-form { display:flex; flex-direction:column; gap:8px; margin-top:8px; }
  .pkg-form input { background:var(--bg); border:1px solid var(--border); border-radius:6px; padding:6px 10px; color:var(--fg); font-family:ui-monospace,monospace; font-size:12px; }
  svg { width:100%; height:100%; min-height:300px; background:var(--bg); }
</style>
</head>
<body>
  <header>
    <div class="brand">
      <span class="badge">.th</span>
      <span>TypeHuman Studio</span>
      <span id="cwdLabel" class="muted" style="font-family:ui-monospace,monospace;font-size:11px;"></span>
    </div>
    <div class="actions">
      <button id="saveBtn">Save (Cmd+S)</button>
      <button id="buildTsBtn">Export .ts</button>
      <button id="buildTsxBtn">Export Next.js .tsx</button>
      <button id="runBtn" class="primary">▶ Run (Cmd+Enter)</button>
    </div>
  </header>

  <div class="syms">
    <span>Insert:</span>
    <button data-sym="π">π</button>
    <button data-sym="∑">∑</button>
    <button data-sym="∫">∫</button>
    <button data-sym="∂">∂</button>
    <button data-sym="√">√</button>
    <button data-sym="·">·</button>
    <button data-sym="fn name(x: float) -> float {\n  return x\n}">fn</button>
    <button data-sym="class Model {\n  constructor(name: str) {\n    this.name = name\n  }\n}">class</button>
    <button data-sym="allow { fs: false, net: false, exec: false }">allow</button>
  </div>

  <div class="workspace">
    <aside class="sidebar">
      <div>
        <div class="sec-title">Learn &amp; Recipes</div>
        <div id="recipeList"></div>
      </div>
      <div>
        <div class="sec-title">Workspace .th Files</div>
        <div id="fileList"></div>
      </div>
    </aside>

    <section class="editor-wrap">
      <div class="pane-head">
        <span id="activeFile">main.th</span>
        <span id="statusBadge">Ready</span>
      </div>
      <div class="editor-body">
        <div class="gutter" id="gutter">1</div>
        <textarea id="editor" spellcheck="false"></textarea>
      </div>
    </section>

    <section class="right-pane">
      <div class="tabs">
        <button class="tab active" data-tab="term">Terminal</button>
        <button class="tab" data-tab="graph">Knowledge Graph</button>
        <button class="tab" data-tab="pkg">Adapters &amp; Packages</button>
      </div>

      <div class="tab-panel active" id="tab-term">
        <pre class="term-out" id="output">Ready. Press Cmd/Ctrl+Enter to run, or type a CLI command below (e.g. doctor, explain main.th, adapters).</pre>
        <form class="term-in" id="termForm">
          <span>th&gt;</span>
          <input id="termCmd" placeholder="doctor | adapters | explain main.th | check main.th" />
          <button type="submit">Exec</button>
        </form>
      </div>

      <div class="tab-panel" id="tab-graph">
        <div style="padding:10px 14px;border-bottom:1px solid var(--border);font-size:12px;color:var(--muted);" id="graphCaps">
          Run code to inspect live Knowledge Graph nodes, Time/Space complexity &amp; Sandbox permissions.
        </div>
        <svg id="graphSvg" viewBox="0 0 560 360"></svg>
      </div>

      <div class="tab-panel" id="tab-pkg">
        <div class="card">
          <strong>Polyglot Adapters (Built-in)</strong>
          <p class="muted" style="margin:6px 0;">Add <code>allow { exec: true }</code> and call any language directly:</p>
          <div id="adapterList" class="muted" style="font-family:ui-monospace,monospace;line-height:1.6;"></div>
        </div>
        <div class="card">
          <strong>Create a Reusable .th Package</strong>
          <p class="muted" style="margin:4px 0;">Generates <code>&lt;name&gt;/th.json</code> + <code>&lt;name&gt;/index.th</code> ready for <code>use x from "./&lt;name&gt;"</code> or npm.</p>
          <form class="pkg-form" id="pkgForm">
            <input id="pkgName" placeholder="my-th-math" required />
            <button type="submit" class="primary">Create Package</button>
          </form>
          <div id="pkgMsg" class="ok" style="margin-top:8px;font-family:ui-monospace,monospace;"></div>
        </div>
      </div>
    </section>
  </div>

<script>
const RECIPES = [
  {
    name: "1. Hello & Exact Math",
    code: \`allow { fs: false, net: false }

price = dec("0.1").add("0.2")
print("Exact 0.1 + 0.2 =", price.toString())
print("Sum ∑([1, 2, 3, 4]) =", ∑([1, 2, 3, 4]))
\`
  },
  {
    name: "2. Natural Matrices & Vectors",
    code: \`allow { fs: false, net: false }

a = [[1, 2], [3, 4]]
b = [[5, 6], [7, 8]]
print("A * B =", json.stringify(a * b))
print("2 * A =", json.stringify(2 * a))
print("Dot [1,2] · [3,4] =", [1, 2] · [3, 4])
\`
  },
  {
    name: "3. OOP Classes & Inheritance",
    code: \`allow { fs: false, net: false }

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
print(dog.speak())
\`
  },
  {
    name: "4. Trees & Graphs",
    code: \`allow { fs: false, net: false }

root = Tree("CEO")
eng = root.addChild("CTO")
eng.addChild("ML Lead")
print("Tree BFS:", json.stringify(root.bfs()))

g = Graph(false)
g.addEdge("A", "B")
g.addEdge("B", "C")
print("Shortest A->C:", json.stringify(g.shortestPath("A", "C")))
\`
  },
  {
    name: "5. Polyglot (Python + R + Rust)",
    code: \`allow { exec: true }

pyOut = py.run("return sum(x*x for x in [1,2,3])")
print("Python:", pyOut)
// Also works with r.run("mean(c(10,20,30))") & rust.run(...)
\`
  },
  {
    name: "6. REST API & MCP Tool",
    code: \`allow { net: false }

api.route("GET", "/health", (req) => ({ ok: true }))
mcp.tool("double", "Double x", (args) => args.x * 2)
print("Routes:", json.stringify(api.routes()))
print("MCP call:", mcp.call("double", { x: 21 }))
\`
  },
  {
    name: "7. 3-in-1 (Python + .th + Rust)",
    code: \`allow { exec: true }

// 1. Rust TokenBucket rate limiter (native speed)
rustRes = rust.run(\\\`
trait Clock { fn now_ms(&self) -> u64; }
struct FixedClock(u64);
impl Clock for FixedClock { fn now_ms(&self) -> u64 { self.0 } }
fn main() {
    let clk = FixedClock(1000);
    println!("rust_clock={}", clk.now_ms());
}
\\\`)

// 2. Python OOP Backpack (ABC + Potion + Scroll)
pyItems = py.run(\\\`
from abc import ABC, abstractmethod
class Item(ABC):
    def __init__(self, name, weight): self.name, self.weight = name, weight
    @abstractmethod
    def use(self): ...
class Potion(Item):
    def use(self): return f"Drank {self.name} (+25 HP)"
class Scroll(Item):
    def use(self): return f"Cast Arc Bolt from {self.name}"
pack = [Potion("Minor Vial", 0.5), Scroll("Spark", 0.2)]
return [i.use() for i in pack]
\\\`)

// 3. TypeHuman (.th) NotificationCenter broadcasts both!
class BannerChannel {
  constructor(id: str) { this.id = id; this.count = 0 }
  fn deliver(msg: str) -> str {
    this.count = this.count + 1
    return "[" + this.id + " #" + this.count + "] " + msg
  }
}

banner = new BannerChannel("top-bar")
print(banner.deliver("Rust: " + rustRes))
for (msg of pyItems) {
  print(banner.deliver(msg))
}
\`
  }
];

const editor = document.getElementById("editor");
const gutter = document.getElementById("gutter");
const output = document.getElementById("output");
const activeFileEl = document.getElementById("activeFile");
const statusBadge = document.getElementById("statusBadge");

function syncGutter() {
  const count = editor.value.split("\\n").length;
  gutter.textContent = Array.from({ length: count }, (_, i) => i + 1).join("\\n");
}
editor.addEventListener("input", syncGutter);
editor.addEventListener("scroll", () => { gutter.scrollTop = editor.scrollTop; });

function renderGraph(graph) {
  const svg = document.getElementById("graphSvg");
  const capsEl = document.getElementById("graphCaps");
  svg.innerHTML = "";
  if (!graph) return;
  const c = graph.capabilities || {};
  capsEl.textContent = \`Nodes: \${graph.nodes.length} | Edges: \${graph.edges.length} | Sandbox: fs=\${JSON.stringify(c.fs)} net=\${c.net} exec=\${c.exec}\`;

  const nodes = graph.nodes || [];
  const positions = new Map();
  nodes.forEach((n, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    positions.set(n.id, { x: 130 + col * 280, y: 60 + row * 90 });
  });

  (graph.edges || []).forEach((e) => {
    const p1 = positions.get(e.from), p2 = positions.get(e.to);
    if (!p1 || !p2) return;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", p1.x); line.setAttribute("y1", p1.y);
    line.setAttribute("x2", p2.x); line.setAttribute("y2", p2.y);
    line.setAttribute("stroke", "#3f3f46"); line.setAttribute("stroke-width", "1.5");
    svg.appendChild(line);
  });

  nodes.forEach((n) => {
    const pos = positions.get(n.id);
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", pos.x - 95); rect.setAttribute("y", pos.y - 22);
    rect.setAttribute("width", "190"); rect.setAttribute("height", "44");
    rect.setAttribute("rx", "8"); rect.setAttribute("fill", "#18181d");
    rect.setAttribute("stroke", n.kind === "capability" ? "#fbbf24" : n.kind === "bridge" ? "#60a5fa" : "#4ade80");
    const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
    txt.setAttribute("x", pos.x); txt.setAttribute("y", pos.y - 2);
    txt.setAttribute("text-anchor", "middle"); txt.setAttribute("fill", "#fafafa");
    txt.setAttribute("font-size", "11"); txt.setAttribute("font-family", "ui-monospace,monospace");
    txt.textContent = n.label.slice(0, 26);
    const sub = document.createElementNS("http://www.w3.org/2000/svg", "text");
    sub.setAttribute("x", pos.x); sub.setAttribute("y", pos.y + 13);
    sub.setAttribute("text-anchor", "middle"); sub.setAttribute("fill", "#a1a1aa");
    sub.setAttribute("font-size", "10"); sub.setAttribute("font-family", "ui-monospace,monospace");
    sub.textContent = n.meta && n.meta.estimatedTime ? \`\${n.kind} · \${n.meta.estimatedTime}\` : n.kind;
    g.appendChild(rect); g.appendChild(txt); g.appendChild(sub);
    svg.appendChild(g);
  });
}

async function runCode() {
  statusBadge.textContent = "Running...";
  const res = await fetch("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: editor.value, fileName: activeFileEl.textContent })
  });
  const data = await res.json();
  output.innerHTML = "";
  const div = document.createElement("div");
  div.className = data.ok ? "ok" : "err";
  div.textContent = data.ok ? (data.stdout.length ? data.stdout.join("\\n") : "(completed with no output)") : data.errors.join("\\n");
  output.appendChild(div);
  if (data.graph) renderGraph(data.graph);
  statusBadge.textContent = data.ok ? "OK" : "Error";
}

async function saveFile() {
  const res = await fetch("/api/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: activeFileEl.textContent, code: editor.value })
  });
  const data = await res.json();
  statusBadge.textContent = data.ok ? "Saved" : "Save failed";
  loadWorkspace();
}

async function exportTarget(target) {
  const res = await fetch("/api/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: activeFileEl.textContent, code: editor.value, target })
  });
  const data = await res.json();
  output.innerHTML = "";
  const div = document.createElement("div");
  div.className = data.ok ? "ok" : "err";
  div.textContent = data.ok ? \`Exported \${data.outFile}:\\n\\n\${data.code}\` : data.error;
  output.appendChild(div);
}

async function loadWorkspace() {
  const res = await fetch("/api/workspace");
  const data = await res.json();
  document.getElementById("cwdLabel").textContent = data.cwd;
  const fl = document.getElementById("fileList");
  fl.innerHTML = "";
  data.files.forEach((f) => {
    const btn = document.createElement("button");
    btn.className = "list-btn" + (f === activeFileEl.textContent ? " active" : "");
    btn.textContent = f;
    btn.onclick = async () => {
      const r = await fetch("/api/file?name=" + encodeURIComponent(f));
      const d = await r.json();
      activeFileEl.textContent = f;
      editor.value = d.code;
      syncGutter();
      loadWorkspace();
    };
    fl.appendChild(btn);
  });
  const al = document.getElementById("adapterList");
  al.innerHTML = data.adapters.map((a) => \`<div>• <strong>\${a.name}.run(...)</strong> — \${a.description}</div>\`).join("");
}

const rl = document.getElementById("recipeList");
RECIPES.forEach((r, i) => {
  const btn = document.createElement("button");
  btn.className = "list-btn";
  btn.textContent = r.name;
  btn.onclick = () => {
    activeFileEl.textContent = "sandbox.th";
    editor.value = r.code;
    syncGutter();
    runCode();
  };
  rl.appendChild(btn);
  if (i === 0) {
    editor.value = r.code;
    syncGutter();
  }
});

document.querySelectorAll(".tab").forEach((t) => {
  t.onclick = () => {
    document.querySelectorAll(".tab").forEach((x) => x.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((x) => x.classList.remove("active"));
    t.classList.add("active");
    document.getElementById("tab-" + t.getAttribute("data-tab")).classList.add("active");
  };
});

document.querySelectorAll("[data-sym]").forEach((btn) => {
  btn.onclick = () => {
    const sym = btn.getAttribute("data-sym").replace(/\\\\n/g, "\\n");
    const s = editor.selectionStart, e = editor.selectionEnd;
    editor.value = editor.value.slice(0, s) + sym + editor.value.slice(e);
    editor.selectionStart = editor.selectionEnd = s + sym.length;
    syncGutter();
    editor.focus();
  };
});

document.getElementById("termForm").onsubmit = async (e) => {
  e.preventDefault();
  const cmdInput = document.getElementById("termCmd");
  const cmd = cmdInput.value.trim();
  if (!cmd) return;
  cmdInput.value = "";
  const res = await fetch("/api/terminal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ command: cmd })
  });
  const data = await res.json();
  const div = document.createElement("div");
  div.className = data.ok ? "ok" : "err";
  div.textContent = "\\n$ th " + cmd + "\\n" + data.output;
  output.appendChild(div);
  output.scrollTop = output.scrollHeight;
};

document.getElementById("pkgForm").onsubmit = async (e) => {
  e.preventDefault();
  const name = document.getElementById("pkgName").value.trim();
  const res = await fetch("/api/package", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name })
  });
  const data = await res.json();
  document.getElementById("pkgMsg").textContent = data.ok ? data.message : data.error;
  loadWorkspace();
};

document.getElementById("runBtn").onclick = runCode;
document.getElementById("saveBtn").onclick = saveFile;
document.getElementById("buildTsBtn").onclick = () => exportTarget("ts");
document.getElementById("buildTsxBtn").onclick = () => exportTarget("tsx");

editor.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); runCode(); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveFile(); }
});

loadWorkspace();
runCode();
</script>
</body>
</html>`;

function launchAppWindow(url: string): void {
  const plat = os.platform();
  if (plat === "darwin") {
    const appBrowsers = [
      "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"
    ];
    const found = appBrowsers.find((p) => fs.existsSync(p));
    if (found) {
      execFile(found, [`--app=${url}`], () => {});
      return;
    }
    execFile("open", [url], () => {});
    return;
  }
  if (plat === "linux") execFile("xdg-open", [url], () => {});
  else if (plat === "win32") execFile("cmd", ["/c", "start", url], () => {});
}

export function startIdeServer(port = 4321): void {
  const cwd = process.env.INIT_CWD || process.cwd();

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);

    if (req.method === "GET" && reqUrl.pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(IDE_HTML);
      return;
    }

    if (req.method === "GET" && reqUrl.pathname === "/api/workspace") {
      const files: string[] = [];
      for (const entry of fs.readdirSync(cwd)) {
        if (entry.endsWith(".th")) files.push(entry);
      }
      const exDir = path.join(cwd, "examples");
      if (fs.existsSync(exDir)) {
        for (const entry of fs.readdirSync(exDir)) {
          if (entry.endsWith(".th")) files.push(`examples/${entry}`);
        }
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ cwd, files, adapters: listAdapters() }));
      return;
    }

    if (req.method === "GET" && reqUrl.pathname === "/api/file") {
      const name = reqUrl.searchParams.get("name") ?? "";
      const targetPath = path.resolve(cwd, name);
      if (!targetPath.startsWith(path.resolve(cwd)) || !fs.existsSync(targetPath)) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "File not found" }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ code: fs.readFileSync(targetPath, "utf8") }));
      return;
    }

    if (req.method === "POST") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > 2_000_000) req.destroy();
      });
      req.on("end", () => {
        try {
          const parsed = JSON.parse(body || "{}") as Record<string, string>;

          if (reqUrl.pathname === "/api/run") {
            const result = executeThSnippet(parsed.code ?? "", parsed.fileName || "main.th");
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(result));
            return;
          }

          if (reqUrl.pathname === "/api/save") {
            const targetPath = path.resolve(cwd, parsed.fileName || "main.th");
            if (!targetPath.startsWith(path.resolve(cwd))) throw new Error("Invalid path");
            fs.writeFileSync(targetPath, parsed.code ?? "", "utf8");
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: true }));
            return;
          }

          if (reqUrl.pathname === "/api/export") {
            const fileName = parsed.fileName || "main.th";
            const target = parsed.target === "tsx" ? "tsx" : "ts";
            const out =
              target === "tsx"
                ? compileToTsxComponent(fileName, parsed.code ?? "")
                : compileToTypeScriptModule(fileName, parsed.code ?? "");
            if (!out.check.ok) {
              res.writeHead(200, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ ok: false, error: out.check.diagnostics.map((d) => d.message).join("\n") }));
              return;
            }
            const outFile = fileName.replace(/\.th$/, target === "tsx" ? ".th.tsx" : ".th.ts");
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: true, outFile, code: out.tsCode }));
            return;
          }

          if (reqUrl.pathname === "/api/package") {
            const safeName = (parsed.name || "").replace(/[^A-Za-z0-9_-]/g, "");
            if (!safeName) throw new Error("Invalid package name");
            const dir = path.join(cwd, safeName);
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, "th.json"), JSON.stringify({ name: safeName, version: "0.1.0", main: "index.th" }, null, 2));
            fs.writeFileSync(path.join(dir, "index.th"), `fn greet(name: str) -> str {\n  return "Hello from ${safeName}, " + name\n}\n`);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: true, message: `Created ${safeName}/th.json & index.th! Import via: use pkg from "./${safeName}"` }));
            return;
          }

          if (reqUrl.pathname === "/api/terminal") {
            const parts = (parsed.command || "").trim().split(/\s+/).filter(Boolean);
            const cliEntry = process.argv[1];
            const out = execFileSync(process.execPath, [cliEntry, ...parts], {
              cwd,
              encoding: "utf8",
              timeout: 10000
            });
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: true, output: out }));
            return;
          }

          res.writeHead(404);
          res.end("Not Found");
        } catch (err) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, okRun: false, output: String(err), error: String(err), errors: [String(err)] }));
        }
      });
      return;
    }

    res.writeHead(404);
    res.end("Not Found");
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE" && port < 4350) {
      startIdeServer(port + 1);
      return;
    }
    throw err;
  });

  server.listen(port, "127.0.0.1", () => {
    const url = `http://127.0.0.1:${port}`;
    console.log(`TypeHuman Studio App running at ${url}`);
    console.log(`Press Ctrl+C to stop.`);
    launchAppWindow(url);
  });
}
