import { execFile } from "node:child_process";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import vm from "node:vm";
import { checkSource } from "./checker.js";
import { compileSource } from "./compiler.js";
import { dec, Decimal } from "./decimal.js";
import { buildKnowledgeGraph } from "./graph.js";
import { TH_MATH } from "./math.js";
import { createSandboxedOs } from "./sandbox.js";
import { createGraph, createJsonRuntime, createList, createQueue, createTree, createWebAndMcpRuntime } from "./stdlib.js";
import { createCanaryToken, inspectCanary, createMathChallenge, verifyMathChallenge } from "@typehuman/honeypot";

export interface ExecResult {
  ok: boolean;
  stdout: string[];
  errors: string[];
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
  const lineMatch = e.stack?.match(/:(\d+):\d+/);
  const lineNo = lineMatch ? Math.max(1, Number(lineMatch[1]) - lineOffset) : null;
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

export function executeThSnippet(source: string, fileName = "playground.th"): ExecResult {
  const stdout: string[] = [];
  const errors: string[] = [];
  const cwd = process.env.INIT_CWD || process.cwd();
  const virtualPath = path.join(cwd, fileName);

  const check = checkSource(virtualPath, source);
  if (!check.ok) {
    return {
      ok: false,
      stdout,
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
      errors: [err instanceof Error ? err.message : String(err)]
    };
  }

  const graph = buildKnowledgeGraph(virtualPath, source);
  const perms = compiled.check.capabilities ?? { fs: false, net: false, exec: false };
  const osSandbox = createSandboxedOs(perms, cwd);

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
        throw new Error(`input(${JSON.stringify(promptText)}) requires Terminal mode. Run: th <file.th>`);
      },
      assert: (cond: unknown, message = "Assertion failed") => {
        if (!cond) throw new Error(message);
      },
      __th_test: () => {},
      ...TH_MATH,
      Decimal,
      dec,
      List: createList,
      Queue: createQueue,
      Tree: createTree,
      Graph: createGraph,
      ...createWebAndMcpRuntime(perms),
      json: createJsonRuntime(),
      trap: {
        canary: createCanaryToken,
        inspect: inspectCanary,
        challenge: createMathChallenge,
        verify: verifyMathChallenge
      },
      os: osSandbox
    },
    { codeGeneration: { strings: false, wasm: false } }
  );

  try {
    const out = vm.runInContext(compiled.jsCode, context, { filename: fileName, timeout: 3000 });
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

  let buffer: string[] = [];
  rl.prompt();

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (trimmed === ":exit" || trimmed === ":quit") {
      rl.close();
      return;
    }
    if (trimmed === ":clear") {
      buffer = [];
      console.log("Buffer cleared.");
      rl.prompt();
      return;
    }
    if (trimmed === ":help") {
      console.log("Commands: :help, :clear, :exit");
      console.log("Tip: Try `x = 0.1 + 0.2; print(x)` or `print(π * 2)`");
      rl.prompt();
      return;
    }
    if (!trimmed) {
      rl.prompt();
      return;
    }

    buffer.push(line);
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
<title>TypeHuman (.th) Studio</title>
<style>
  :root { color-scheme: dark; --bg:#0e0e10; --card:#18181b; --border:#27272a; --fg:#fafafa; --muted:#a1a1aa; --acc:#fafafa; --acc-fg:#09090b; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background:var(--bg); color:var(--fg); display:flex; flex-direction:column; height:100vh; }
  header { display:flex; align-items:center; justify-content:space-between; padding:12px 18px; border-bottom:1px solid var(--border); background:var(--card); }
  .brand { display:flex; align-items:center; gap:10px; font-weight:600; font-size:14px; }
  .badge { background:#09090b; border:1px solid #3f3f46; border-radius:8px; padding:4px 8px; font-family:ui-monospace,monospace; font-weight:700; }
  .actions { display:flex; gap:8px; align-items:center; }
  button { cursor:pointer; border-radius:8px; border:1px solid var(--border); background:#27272a; color:var(--fg); padding:7px 14px; font-size:12px; font-weight:500; }
  button.primary { background:var(--acc); color:var(--acc-fg); border-color:var(--acc); font-weight:600; }
  .syms { display:flex; gap:6px; padding:8px 18px; border-bottom:1px solid var(--border); background:#121215; flex-wrap:wrap; align-items:center; }
  .syms span { font-size:11px; color:var(--muted); margin-right:4px; }
  .syms button { padding:3px 9px; font-family:ui-monospace,monospace; font-size:12px; }
  main { flex:1; display:grid; grid-template-columns:1fr 1fr; min-height:0; }
  @media (max-width:800px) { main { grid-template-columns:1fr; grid-template-rows:1fr 1fr; } }
  .pane { display:flex; flex-direction:column; min-height:0; border-right:1px solid var(--border); }
  .pane-title { padding:8px 14px; font-size:11px; font-family:ui-monospace,monospace; color:var(--muted); border-bottom:1px solid var(--border); background:#141417; }
  textarea { flex:1; width:100%; border:0; outline:0; resize:none; padding:16px; background:var(--bg); color:var(--fg); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; line-height:1.6; }
  pre { flex:1; margin:0; padding:16px; overflow:auto; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; line-height:1.6; white-space:pre-wrap; }
  .ok { color:#4ade80; } .err { color:#f87171; } .meta { color:var(--muted); font-size:12px; margin-top:10px; }
</style>
</head>
<body>
  <header>
    <div class="brand"><span class="badge">.th</span> TypeHuman Studio — Local IDE &amp; Terminal Runner</div>
    <div class="actions">
      <button id="clearBtn">Clear Output</button>
      <button id="runBtn" class="primary">Run (Cmd/Ctrl + Enter)</button>
    </div>
  </header>
  <div class="syms">
    <span>Symbols:</span>
    <button data-sym="π">π</button>
    <button data-sym="∑">∑</button>
    <button data-sym="∫">∫</button>
    <button data-sym="∂">∂</button>
    <button data-sym="√">√</button>
    <button data-sym="·">·</button>
    <button data-sym="fn name(x: float) -> float {\n  return x\n}">fn</button>
    <button data-sym="allow { fs: false, net: false, exec: false }">allow</button>
  </div>
  <main>
    <section class="pane">
      <div class="pane-title">main.th</div>
      <textarea id="editor" spellcheck="false">// TypeHuman (.th) Local IDE
allow { net: false, fs: false }

fn circle_area(r: float) -> float {
  return π * r * r
}

price = 0.1 + 0.2
print("Exact decimal 0.1 + 0.2 =", price)
print("Circle area (r=3):", circle_area(3))
</textarea>
    </section>
    <section class="pane" style="border-right:0">
      <div class="pane-title">Terminal Output</div>
      <pre id="output">Click "Run" to execute locally with th...</pre>
    </section>
  </main>
<script>
const editor = document.getElementById("editor");
const output = document.getElementById("output");
async function runCode() {
  output.textContent = "Running...";
  const res = await fetch("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: editor.value })
  });
  const data = await res.json();
  output.innerHTML = "";
  const lines = data.ok ? (data.stdout.length ? data.stdout : ["(no output)"]) : data.errors;
  const el = document.createElement("div");
  el.className = data.ok ? "ok" : "err";
  el.textContent = lines.join("\\n");
  output.appendChild(el);
  if (data.graphSummary) {
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = "Knowledge Graph: " + data.graphSummary;
    output.appendChild(meta);
  }
}
document.getElementById("runBtn").onclick = runCode;
document.getElementById("clearBtn").onclick = () => { output.textContent = ""; };
document.querySelectorAll("[data-sym]").forEach((btn) => {
  btn.onclick = () => {
    const sym = btn.getAttribute("data-sym").replace(/\\\\n/g, "\\n");
    const s = editor.selectionStart, e = editor.selectionEnd;
    editor.value = editor.value.slice(0, s) + sym + editor.value.slice(e);
    editor.selectionStart = editor.selectionEnd = s + sym.length;
    editor.focus();
  };
});
editor.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    runCode();
  }
});
</script>
</body>
</html>`;

export function startIdeServer(port = 4321): void {
  const server = http.createServer((req, res) => {
    if (req.method === "GET" && req.url === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(IDE_HTML);
      return;
    }
    if (req.method === "POST" && req.url === "/api/run") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > 1_000_000) req.destroy();
      });
      req.on("end", () => {
        try {
          const parsed = JSON.parse(body) as { code?: string };
          const result = executeThSnippet(parsed.code ?? "", "studio.th");
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(result));
        } catch (err) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, stdout: [], errors: [String(err)] }));
        }
      });
      return;
    }
    res.writeHead(404);
    res.end("Not Found");
  });

  server.listen(port, "127.0.0.1", () => {
    const url = `http://127.0.0.1:${port}`;
    console.log(`TypeHuman Studio IDE running at ${url}`);
    console.log(`Press Ctrl+C to stop.`);
    const plat = os.platform();
    if (plat === "darwin") execFile("open", [url], () => {});
    else if (plat === "linux") execFile("xdg-open", [url], () => {});
    else if (plat === "win32") execFile("cmd", ["/c", "start", url], () => {});
  });
}
