"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy, ArrowRight, Layers, Code2, Cpu, Terminal, Blocks } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";

interface ExampleRecipe {
  id: string;
  category: "New Project" | "Existing Frameworks" | "Build Frameworks" | "Polyglot & Plugins";
  title: string;
  summary: string;
  steps: string;
  code: string;
  langLabel: string;
}

const RECIPES: ExampleRecipe[] = [
  {
    id: "prod-fullstack",
    category: "New Project",
    title: "Production Demo: Full-Stack Web App + Realtime Benchmark",
    summary:
      "Serves HTML (GET /), REST API, MCP tools, Design-by-Contract (requires/ensures), and a live native vs Python benchmark.",
    steps: "Run `th examples/fullstack-app/server.th` (or `th examples/fullstack-app/benchmark.th`).",
    langLabel: "examples/fullstack-app/server.th",
    code: `allow { fs: "./", net: true, exec: false }

pyMath = py.import("math") // direct Python function import (when exec: true)
requires(10 > 0, "Amount must be positive")
api.route("GET", "/", () => os.readText("examples/fullstack-app/public/index.html"))
api.serve(8080)`
  },
  {
    id: "prod-tinymuskbot",
    category: "Polyglot & Plugins",
    title: "Production Demo: 7-Language Tiny GPT (TinyMuskBot)",
    summary:
      "Fetches live Wikipedia data for Elon Musk & Sundar Pichai and runs C, C++20, Rust, Go, Python, TS, and .th matrix attention in one file.",
    steps: "Clone the repo and run `th examples/tinymuskbot/main.th` (or `th examples/tinymuskbot/chat.th` for interactive LLM Q&A).",
    langLabel: "examples/tinymuskbot/main.th",
    code: `allow { exec: true, net: true, fs: "./" }

musk = rest.get("https://en.wikipedia.org/api/rest_v1/page/summary/Elon_Musk")
pichai = rest.get("https://en.wikipedia.org/api/rest_v1/page/summary/Sundar_Pichai")

cStats = c.run('#include <stdio.h>\\nint main(void){printf("C-tokenizer ready");return 0;}')
rustSoftmax = rust.run('fn main(){println!("[0.731, 0.269]");}')
attention = matrix([[1, 0], [0, 1]]).mul([[2, 1], [1, 2]])`
  },
  {
    id: "prod-api-mcp",
    category: "New Project",
    title: "Production Demo: REST API + MCP Tool Server",
    summary:
      "Self-contained microservice combining REST routes, AI-agent MCP tools, a FIFO Queue, and exact base-10 decimal pricing.",
    steps: "Run `th examples/api-mcp-service/main.th` (uncomment `api.serve(3000)` to bind live HTTP).",
    langLabel: "examples/api-mcp-service/main.th",
    code: `allow { fs: false, net: true, exec: false }

orderQueue = Queue([])
mcp.tool("quote_order", "Exact total with tax", (args) => {
  const subtotal = dec("29.99").mul(String(args.qty ?? 1))
  return { total: subtotal.add(subtotal.mul("0.0825")).toString() }
})
api.route("GET", "/health", () => ({ status: "ok" }))`
  },
  {
    id: "prod-fintech-ledger",
    category: "New Project",
    title: "Production Demo: Exact-Decimal Fintech Ledger & Fraud Graph",
    summary:
      "Zero-drift base-10 accounting (no 0.1 + 0.2 float bug), Graph cycle detection for circular money flow, JSON audit log, and built-in tests.",
    steps: "Run `th examples/fintech-ledger/main.th`.",
    langLabel: "examples/fintech-ledger/main.th",
    code: `allow { fs: "./", net: false, exec: false }

txGraph = Graph(true)
txGraph.addEdge("acct_alice", "acct_bob")
txGraph.addEdge("acct_bob", "acct_carol")
txGraph.addEdge("acct_carol", "acct_alice")

print("Cycle:", txGraph.shortestPath("acct_bob", "acct_alice"))
print("0.1 + 0.2 == 0.3?", dec("0.1").add("0.2").eq("0.3"))`
  },
  {
    id: "prod-data-matrix",
    category: "Polyglot & Plugins",
    title: "Production Demo: Scientific Computing & Polyglot Matrix",
    summary:
      "Combines native calculus (∫, ∂), vector dot(), matrix.mul/det, Rust L2 norm, and Python statistics in one deterministic file.",
    steps: "Run `th examples/data-science-matrix/main.th`.",
    langLabel: "examples/data-science-matrix/main.th",
    code: `allow { fs: false, net: false, exec: true }

fn f(x: float) -> float { return x * x }
print("∫ x² dx [0..3]:", ∫(f, 0, 3))
print("det([[2,1],[1,3]]):", matrix.det([[2, 1], [1, 3]]))`
  },
  {
    id: "new-project",
    category: "New Project",
    title: "Start a New TypeHuman (.th) Project",
    summary:
      "Initialize a project in 10 seconds with math, matrices, loops, json, and interactive terminal input.",
    steps: "Run `th init`, edit `main.th`, and run `th main.th` (or click ▶ in VS Code / Cursor / Antigravity).",
    langLabel: "main.th",
    code: `allow { fs: false, net: false }

name = input("Your name: ")
a = [[1, 2], [3, 4]]
b = [[5, 6], [7, 8]]

print("Hello,", name)
print("Matrix A * B =", json.pretty(a * b))

for (item of [10, 20, 30]) {
  print("Item:", item)
}`
  },
  {
    id: "nextjs-tsx",
    category: "Existing Frameworks",
    title: "Integrate into Next.js / React (.tsx & .ts)",
    summary:
      "Compile deterministic .th business math or UI helpers directly into Next.js Client Components (.th.tsx) or Server Actions (.th.ts).",
    steps: "Run `th build pricing.th --target=tsx` (or `--target=ts`), then import it in `app/page.tsx`.",
    langLabel: "pricing.th  →  app/page.tsx",
    code: `// 1. pricing.th
fn calcTotal(price: decimal, qty: int) -> decimal {
  return dec(price).mul(qty)
}

// 2. Compile to Next.js Client Component or TS module:
// $ th build pricing.th --target=tsx
// $ th build pricing.th --target=ts

// 3. Import in app/page.tsx:
// import Pricing, { calcTotal } from "./pricing.th";`
  },
  {
    id: "python-django",
    category: "Existing Frameworks",
    title: "Use inside Python / Django / FastAPI",
    summary:
      "Install the Python package (`pip install typehuman`) to execute verified .th workflows from Django views or FastAPI routes.",
    steps: "Install with `pip install typehuman`, then call `typehuman.run(...)` or `typehuman.check(...)`.",
    langLabel: "views.py",
    code: `import typehuman

def checkout_summary(request):
    result = typehuman.run("billing/calculate.th")
    return {"status": "ok", "output": result}`
  },
  {
    id: "polyglot-bridge",
    category: "Polyglot & Plugins",
    title: "Combine Python, Rust, Go & PHP in One .th File",
    summary:
      "Use your favorite language libraries (Python math/ML, Rust speed, Go concurrency, PHP web) without writing glue code.",
    steps: "Declare `allow { exec: true }` at the top of your `.th` file and call `py.run`, `rust.run`, `go.run`, or `php.run`.",
    langLabel: "polyglot.th",
    code: `allow { exec: true }

pyOut = py.run("import math; return math.sin(math.pi / 2)")
rustOut = rust.run("println!(\\"Fast Rust output!\\");")
goOut = go.run("package main\\nimport \\"fmt\\"\\nfunc main() { fmt.Println(\\"Go ready\\") }")

print(pyOut, rustOut, goOut)`
  },
  {
    id: "build-framework",
    category: "Build Frameworks",
    title: "Build a REST API, Queue Worker & MCP Server Framework",
    summary:
      "Build your own backend framework or AI agent server on top of TypeHuman's built-in `api.route`, `Queue`, `List`, and `mcp.tool`.",
    steps: "Declare `allow { net: true }` when serving HTTP traffic via `api.serve(4000)`.",
    langLabel: "framework.th",
    code: `allow { net: true }

jobs = Queue(["email:welcome", "invoice:pdf"])
api.route("GET", "/health", (req) => {
  return { ok: true, pending: jobs.size() }
})

mcp.tool("multiply_matrices", "Multiply two 2D matrices", (args) => {
  return args.a * args.b
})

print("Routes:", api.routes())
print("MCP Tools:", json.pretty(mcp.list()))`
  },
  {
    id: "plot-wrapper",
    category: "Polyglot & Plugins",
    title: "Plot Graphs: Rust Math + Python matplotlib (as a .th Package)",
    summary:
      "Compute points fast in Rust (or .th), parse them with json.parse, and plot chart.png with Python matplotlib.",
    steps: "Add `allow { exec: true, fs: \"./\" }` and pass data straight from Rust into `py.run(..., { points })`.",
    langLabel: "plot.th",
    code: `allow { exec: true, fs: "./" }

raw = rust.run(\`
fn main() {
    let ys: Vec<i32> = (0..8).map(|x| x * x).collect();
    println!("{:?}", ys);
}
\`)
points = json.parse(raw)

py.run(\`
import matplotlib.pyplot as plt
plt.plot(range(len(data["points"])), data["points"], marker="o")
plt.title("Computed in Rust, Plotted in Python")
plt.savefig("chart.png")
return "chart.png"
\`, { points: points })`
  },
  {
    id: "tiny-cpu-llm",
    category: "Build Frameworks",
    title: "Flagship: Tiny CPU LLM (Python Transformers + Rust WASM + Go + Next.js)",
    summary:
      "End-to-end AI architecture in one .th file: Python fine-tunes on CPU, Rust compiles the inference kernel to WebAssembly for browsers, Go handles concurrent batching, and `th build --target=tsx` exports to Next.js.",
    steps: "Run `th examples/tiny_llm_pipeline.th` locally, then build Rust to WASM (`wasm-pack build --target web`) for zero-server browser inference.",
    langLabel: "examples/tiny_llm_pipeline.th",
    code: `allow { exec: true, fs: "./" }

// 1. Rust preprocessing & WASM kernel build target
rustMeta = json.parse(rust.run(\`
fn main() { println!("{{\\"vocab\\":50257,\\"device\\":\\"cpu+wasm\\"}}"); }
\`))

// 2. Python CPU fine-tuning (pip install transformers torch)
trainer = py.run(\`
try:
    import transformers
    return {"ready": True, "version": transformers.__version__}
except ImportError:
    return {"ready": False, "hint": "pip install transformers torch"}
\`)

// 3. Go concurrent worker gateway
gw = go.run("fmt.Println(\\"go-gateway: ready\\")")

// 4. Natural .th attention matrix check (Q * K^T)
scores = [[1, 0], [0, 1]] * matrix.transpose([[2, 1], [1, 2]])
print(json.pretty({ rust: rustMeta, python: trainer, go: gw, attention: scores }))`
  },
  {
    id: "three-in-one",
    category: "Polyglot & Plugins",
    title: "3-in-1: Python OOP + TypeHuman Classes + Rust Traits",
    summary:
      "Run Python ABC classes, native .th OOP NotificationCenter, and Rust Traits together inside a single .th file.",
    steps: "Declare `allow { exec: true }` and orchestrate `rust.run(...)`, `py.run(...)`, and `.th` classes seamlessly.",
    langLabel: "orchestrate.th",
    code: `allow { exec: true }

// 1. Rust Trait & Struct (compiled natively)
rustClock = rust.run(\`
trait Clock { fn now_ms(&self) -> u64; }
struct FixedClock(u64);
impl Clock for FixedClock { fn now_ms(&self) -> u64 { self.0 } }
fn main() { println!("clock={}", FixedClock(1000).now_ms()); }
\`)

// 2. Python ABC + Subclasses
pyItems = py.run(\`
from abc import ABC, abstractmethod
class Item(ABC):
    def __init__(self, name): self.name = name
    @abstractmethod
    def use(self): ...
class Potion(Item):
    def use(self): return f"Drank {self.name} (+25 HP)"
return [Potion("Minor Vial").use()]
\`)

// 3. TypeHuman (.th) Class broadcasts both
class BannerChannel {
  constructor(id: str) { this.id = id }
  fn deliver(msg: str) -> str { return "[" + this.id + "] " + msg }
}

ch = new BannerChannel("top-bar")
print(ch.deliver(rustClock))
print(ch.deliver(pyItems[0]))`
  },
  {
    id: "custom-plugin",
    category: "Polyglot & Plugins",
    title: "Create a Custom Adapter (C, C++, C# / .NET, SQL)",
    summary:
      "Official C, C++, C# / .NET, and Java adapters are coming soon — and you can plug in any language today using `registerAdapter()`.",
    steps: "Register your adapter once at startup, then call `<name>.run(...)` inside `.th` with `allow { exec: true }`.",
    langLabel: "plugin.ts  →  app.th",
    code: `import { registerAdapter } from "typehuman";
import { execFileSync } from "node:child_process";

registerAdapter({
  name: "dotnet",
  description: "C# / .NET script adapter",
  run(code, input) {
    // Run via dotnet-script / C# and return JSON
    return { code, input, status: "ok" };
  }
});`
  }
];

const CATEGORIES = [
  "All",
  "New Project",
  "Existing Frameworks",
  "Build Frameworks",
  "Polyglot & Plugins"
] as const;

export default function ExamplesPage() {
  const [filter, setFilter] = useState<(typeof CATEGORIES)[number]>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible =
    filter === "All" ? RECIPES : RECIPES.filter((r) => r.category === filter);

  function copyCode(id: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <div className="space-y-3 border-b border-border pb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-mono text-muted-foreground">
          <Blocks className="h-3.5 w-3.5" />
          Integrations &amp; Framework Cookbook
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          TypeHuman (<code>.th</code>) Examples
        </h1>
        <p className="max-w-2xl text-sm sm:text-base text-muted-foreground">
          Learn how to start a new <code>.th</code> project, drop TypeHuman into
          existing Next.js, Python, Rust, Go, or PHP apps, or build your own
          frameworks and language plugins on top of it.
        </p>

        <div className="flex flex-wrap gap-2 pt-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === cat
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {visible.map((rec) => (
          <article
            key={rec.id}
            className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
          >
            <div className="space-y-2 border-b border-border p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {rec.category === "New Project" && <Terminal className="h-3 w-3" />}
                  {rec.category === "Existing Frameworks" && <Code2 className="h-3 w-3" />}
                  {rec.category === "Build Frameworks" && <Layers className="h-3 w-3" />}
                  {rec.category === "Polyglot & Plugins" && <Cpu className="h-3 w-3" />}
                  {rec.category}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {rec.langLabel}
                </span>
              </div>
              <h2 className="text-lg font-semibold text-card-foreground">
                {rec.title}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {rec.summary}
              </p>
              <p className="text-xs font-mono text-foreground/80">
                {rec.steps}
              </p>
            </div>

            <div className="relative flex-1 bg-background">
              <div className="absolute right-3 top-3 flex items-center gap-1.5">
                <Link
                  href={`/ide?name=${encodeURIComponent(`${rec.id}.th`)}&code=${encodeURIComponent(rec.code)}`}
                  className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[11px] font-mono text-primary hover:bg-accent"
                >
                  Open in IDE
                </Link>
                <button
                  type="button"
                  onClick={() => copyCode(rec.id, rec.code)}
                  className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[11px] font-mono text-muted-foreground hover:text-foreground"
                >
                  {copiedId === rec.id ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedId === rec.id ? "Copied" : "Copy"}
                </button>
              </div>
              <ScrollArea maxHeight="max-h-64">
                <pre className="h-full p-4 pr-36 font-mono text-xs text-foreground">
                  <code>{rec.code}</code>
                </pre>
              </ScrollArea>
            </div>
          </article>
        ))}
      </div>

      <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-muted/40 p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Want to test these live?
          </h3>
          <p className="text-sm text-muted-foreground">
            Open the browser Playground or read the full Reference Docs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/ide"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Open In-Browser IDE
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/doc"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-card-foreground hover:bg-accent"
          >
            Read Docs
          </Link>
        </div>
      </div>
    </div>
  );
}
