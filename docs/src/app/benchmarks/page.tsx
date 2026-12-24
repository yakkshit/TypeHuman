import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Code2, Cpu, Gauge, ShieldAlert, XCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Benchmarks & Case Studies",
  description:
    "Reproducible TypeHuman (.th) correctness and performance benchmarks on Apple M1, plus VEGA Robotics, CareerAgent, and Fintech Ledger case studies."
};

const CORRECTNESS_ROWS = [
  { task: "0.1 + 0.2 == 0.3", th: true, js: false, py: false, rust: false, note: "dec() base-10 vs IEEE-754" },
  { task: "10,000 × 0.01 ledger sum == 100", th: true, js: false, py: false, rust: false, note: "Float drifts to 100.00000000001425" },
  { task: "Default-deny OS sandbox", th: true, js: false, py: false, rust: false, note: "allow { fs, net, exec }" },
  { task: "AST-bound human signature", th: true, js: false, py: false, rust: false, note: "th sign (Ed25519)" }
];

const PERF_BARS = [
  {
    label: "100×100 Matrix Multiply (no NumPy)",
    unit: "ms (lower is better)",
    items: [
      { name: "TypeHuman (.th / Bun)", value: 12.69, pct: 28, highlight: true },
      { name: "Pure Python 3.11 loop", value: 44.56, pct: 100, highlight: false }
    ]
  },
  {
    label: "10,000 Exact-Decimal Ledger Ops (0.01 × 10k)",
    unit: "ms · 0.0 drift",
    items: [
      { name: "TypeHuman dec() (zero drift)", value: 63.04, pct: 100, highlight: true },
      { name: "Python float (drifts +1.4e-11)", value: 0.55, pct: 4, highlight: false }
    ]
  }
];

const CASE_STUDIES = [
  {
    id: "vega-nav",
    title: "VEGA Robotics Navigation Glue",
    before: "Python + C++ subprocess glue + manual JSON parsing",
    after: "Single .th file with allow { exec: true, fs: './' } + matrix.mul()",
    metrics: "1 file vs 4 scripts · 0 pip conflicts · Contract-checked pose updates",
    code: `allow { exec: false, fs: false, net: false }

pose = [[1, 0], [0, 1]]
delta = [[2, 1], [1, 2]]
nextPose = matrix.mul(pose, delta)
print("VEGA Pose:", json.pretty(nextPose))`
  },
  {
    id: "careeragent",
    title: "CareerAgent Resume Pipeline",
    before: "Unpinned global pip install + unverified AI helper scripts",
    after: "Isolated .typehuman/venv via py.require() + th sign AST provenance",
    metrics: "Zero global pip pollution · Ed25519 human-verified orchestration",
    code: `allow { exec: true, net: false, fs: "./" }

// Locally executes isolated .typehuman/venv
print("CareerAgent pipeline ready with sandboxed Python bridge")`
  },
  {
    id: "fintech-ledger",
    title: "Fintech Invoice & Tax Ledger",
    before: "IEEE-754 float drift after 10,000 × $0.01 micro-charges",
    after: "dec() exact base-10 arithmetic + requires() preconditions",
    metrics: "0.000000000000 drift across 10,000 ops (63.04ms on M1)",
    code: `allow { fs: false, net: false }

fn invoice(price: decimal, qty: int) -> decimal {
  requires(qty > 0, "Quantity must be positive")
  return dec(price).mul(qty)
}

print("0.1 + 0.2 =", dec("0.1").add("0.2").toString())
print("Invoice:", invoice("19.99", 3).toString())`
  }
];

export default function BenchmarksPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-16">
      <section className="space-y-4 border-b border-border pb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
          <Gauge className="h-3.5 w-3.5 text-primary" />
          v0.6.7 · Measured on Apple M1 (Bun + Python 3.11)
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Same task. Nine runtimes. One honest table.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every number below was measured directly on an Apple M1 MacBook Air. We show both where TypeHuman wins (exactness, safety, polyglot ergonomics) and where raw native languages win.
        </p>
      </section>

      {/* Correctness Table */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-foreground">Correctness &amp; Safety Audit</h2>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                <th className="px-4 py-3 font-medium">Check</th>
                <th className="px-4 py-3 font-mono font-semibold text-foreground">.th</th>
                <th className="px-4 py-3 font-medium">JS / TS</th>
                <th className="px-4 py-3 font-medium">Python</th>
                <th className="px-4 py-3 font-medium">Rust (f64)</th>
                <th className="px-4 py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {CORRECTNESS_ROWS.map((row) => (
                <tr key={row.task}>
                  <td className="px-4 py-3 font-medium text-foreground">{row.task}</td>
                  {[row.th, row.js, row.py, row.rust].map((ok, i) => (
                    <td key={i} className="px-4 py-3">
                      {ok ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 text-muted-foreground/60" />
                      )}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-xs text-muted-foreground">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Measured Performance Bars */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Measured Apple M1 Timings</h2>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                <th className="px-4 py-3 font-medium">Program (<code>th debug</code>)</th>
                <th className="px-4 py-3 font-mono font-medium">Total Time</th>
                <th className="px-4 py-3 font-mono font-medium">Space (Heap Delta)</th>
                <th className="px-4 py-3 font-medium">Measured Bridge / Breakdown</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-4 py-3 font-mono text-primary">packages/th-dungeon/dungeon.th</td>
                <td className="px-4 py-3 font-mono font-semibold text-emerald-400">2.05 ms</td>
                <td className="px-4 py-3 font-mono text-foreground">0.0 KB</td>
                <td className="px-4 py-3 text-muted-foreground">Pure .th + exact <code>dec()</code> + contracts</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-primary">examples/fintech-ledger/main.th</td>
                <td className="px-4 py-3 font-mono font-semibold text-emerald-400">2.45 ms</td>
                <td className="px-4 py-3 font-mono text-foreground">0.0 KB</td>
                <td className="px-4 py-3 text-muted-foreground">Exact USD ledger + Graph fraud cycle detection</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-primary">examples/hello.th</td>
                <td className="px-4 py-3 font-mono font-semibold text-emerald-400">5.37 ms</td>
                <td className="px-4 py-3 font-mono text-foreground">0.0 KB</td>
                <td className="px-4 py-3 text-muted-foreground"><code>∑([1,2,3])</code> + typed <code>fn momentum()</code></td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-primary">examples/fullstack-app/benchmark.th</td>
                <td className="px-4 py-3 font-mono font-semibold text-emerald-400">23.68 ms</td>
                <td className="px-4 py-3 font-mono text-foreground">0.0 KB</td>
                <td className="px-4 py-3 text-muted-foreground">.th 5,000x ∑: 1.00ms · Rust: 4.35ms · Python: 17.55ms</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-primary">examples/billion-scale/main.th</td>
                <td className="px-4 py-3 font-mono font-semibold text-emerald-400">33.48 ms</td>
                <td className="px-4 py-3 font-mono text-foreground">0.0 KB</td>
                <td className="px-4 py-3 text-muted-foreground">Rust 1B stream: 12.03ms · Python ML: 19.46ms · L2 weight table</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-primary">examples/data-science-matrix/main.th</td>
                <td className="px-4 py-3 font-mono font-semibold text-emerald-400">50.58 ms</td>
                <td className="px-4 py-3 font-mono text-foreground">0.0 KB</td>
                <td className="px-4 py-3 text-muted-foreground">∫, ∂, dot, A*B, det · Rust L2: 5.11ms · Python stats: 44.00ms</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono text-primary">examples/phase2_polyglot.th</td>
                <td className="px-4 py-3 font-mono font-semibold text-emerald-400">167.20 ms</td>
                <td className="px-4 py-3 font-mono text-foreground">0.0 KB</td>
                <td className="px-4 py-3 text-muted-foreground">Live REST + Py: 48.71ms + Go: 30.37ms + Matrix + Queue</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {PERF_BARS.map((group) => (
            <div key={group.label} className="rounded-xl border border-border bg-card p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-foreground">{group.label}</h3>
                <p className="font-mono text-xs text-muted-foreground">{group.unit}</p>
              </div>
              <div className="space-y-3">
                {group.items.map((item) => (
                  <div key={item.name} className="space-y-1">
                    <div className="flex justify-between font-mono text-xs">
                      <span className="text-foreground">{item.name}</span>
                      <span className={item.highlight ? "text-primary font-semibold" : "text-muted-foreground"}>
                        {item.value} ms
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${item.highlight ? "bg-primary" : "bg-muted-foreground/50"}`}
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* 1-Billion-Point Streaming Benchmark */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-foreground">
              1-Billion-Point Streaming Benchmark (Rust + Python + .th)
            </h3>
            <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-primary">
              O(1) Constant Memory · Zero OOM
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Loading 1,000,000,000 float64 points into a naive Python list or JS array crashes with Out-Of-Memory (~8 GB+ RAM). TypeHuman delegates chunked streaming to native Rust (<code>rust.run</code>) and passes only summary statistics to Python ML — keeping peak heap flat.
          </p>
          <div className="overflow-x-auto rounded-lg border border-border bg-background">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Stack (1B Points)</th>
                  <th className="px-3 py-2 font-medium">Peak Memory</th>
                  <th className="px-3 py-2 font-medium">OOM Risk</th>
                  <th className="px-3 py-2 font-medium">ML + Fast Compute</th>
                  <th className="px-3 py-2 font-medium">AI Sandbox</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="px-3 py-2 font-mono font-semibold text-primary">TypeHuman (.th + Rust + Py)</td>
                  <td className="px-3 py-2 font-mono text-emerald-400">O(1) (~16 MB)</td>
                  <td className="px-3 py-2 text-emerald-400">None (chunked)</td>
                  <td className="px-3 py-2 text-foreground">Built-in</td>
                  <td className="px-3 py-2 text-emerald-400">allow &#123; exec &#125;</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-mono text-foreground">Pure Python (list)</td>
                  <td className="px-3 py-2 font-mono text-amber-400">~8–32 GB</td>
                  <td className="px-3 py-2 text-red-400">High (OOM)</td>
                  <td className="px-3 py-2 text-muted-foreground">Slow loops</td>
                  <td className="px-3 py-2 text-muted-foreground">None</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-mono text-foreground">Node.js (Array)</td>
                  <td className="px-3 py-2 font-mono text-amber-400">Heap limit crash</td>
                  <td className="px-3 py-2 text-red-400">High (V8 limit)</td>
                  <td className="px-3 py-2 text-muted-foreground">No PyTorch</td>
                  <td className="px-3 py-2 text-muted-foreground">None</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 font-mono text-foreground">Pure Rust</td>
                  <td className="px-3 py-2 font-mono text-emerald-400">O(1)</td>
                  <td className="px-3 py-2 text-emerald-400">None</td>
                  <td className="px-3 py-2 text-muted-foreground">Manual PyO3 FFI</td>
                  <td className="px-3 py-2 text-muted-foreground">Full OS access</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-xs">
            <span className="rounded border border-border bg-background px-2.5 py-1 text-foreground">
              examples/billion_benchmark.th
            </span>
            <Link href="/doc/Polyglot-and-Use" className="text-primary hover:underline">
              Read Polyglot Guide →
            </Link>
          </div>
        </div>
      </section>

      {/* Project-by-Project Feature, Restriction & Time/Space Complexity Comparison */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-foreground">
          Project Comparisons: Features, Restrictions &amp; Time / Space Complexity
        </h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          How real TypeHuman projects compare against single-language stacks across built-in capabilities, safety restrictions, and Big-O Time &amp; Space complexity.
        </p>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="px-4 py-3 font-medium">.th Features &amp; Bridges</th>
                <th className="px-4 py-3 font-medium">Safety Restrictions</th>
                <th className="px-4 py-3 font-mono font-medium">Time Complexity</th>
                <th className="px-4 py-3 font-mono font-medium">Space Complexity</th>
                <th className="px-4 py-3 font-medium">vs Pure Python / JS / C++</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-primary">TinyMuskBot (7-Lang GPT)</td>
                <td className="px-4 py-3 text-foreground"><code>rest.get</code> + C tokenizer + Rust softmax + <code>matrix.mul</code></td>
                <td className="px-4 py-3 text-emerald-400"><code>allow &#123; exec, net, fs &#125;</code> + no <code>any</code></td>
                <td className="px-4 py-3 font-mono text-foreground">O(n · d²) attention</td>
                <td className="px-4 py-3 font-mono text-foreground">O(n · d)</td>
                <td className="px-4 py-3 text-muted-foreground">Python needs Cython/ctypes; JS lacks native C/Rust speed</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-primary">Tiny LLM Chat</td>
                <td className="px-4 py-3 text-foreground"><code>py.require(["transformers","torch"])</code> + <code>input()</code></td>
                <td className="px-4 py-3 text-emerald-400">Isolated <code>.typehuman/venv</code> + <code>th.lock.json</code></td>
                <td className="px-4 py-3 font-mono text-foreground">O(T · d²) per reply</td>
                <td className="px-4 py-3 font-mono text-foreground">O(M) model weights</td>
                <td className="px-4 py-3 text-muted-foreground">Eliminates global pip conflicts &amp; venv drift</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-primary">Data Science &amp; ML Weights</td>
                <td className="px-4 py-3 text-foreground"><code>inspectWeights()</code> + <code>∑()</code> + <code>r.run()</code> + <code>py.run()</code></td>
                <td className="px-4 py-3 text-emerald-400"><code>dec()</code> exact math + <code>requires()</code> guards</td>
                <td className="px-4 py-3 font-mono text-foreground">O(n) scan / O(n³) matmul</td>
                <td className="px-4 py-3 font-mono text-foreground">O(n) / O(n²)</td>
                <td className="px-4 py-3 text-muted-foreground">Python/R alone lack AST-verified weight pruning &amp; sandboxing</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-mono font-semibold text-primary">Full-Stack Web + MCP</td>
                <td className="px-4 py-3 text-foreground"><code>api.route()</code> + <code>mcp.tool()</code> + <code>Queue</code></td>
                <td className="px-4 py-3 text-emerald-400"><code>allow &#123; fs: "./", net: true &#125;</code> + <code>needs()</code></td>
                <td className="px-4 py-3 font-mono text-foreground">O(1) route / enqueue</td>
                <td className="px-4 py-3 font-mono text-foreground">O(1) per request</td>
                <td className="px-4 py-3 text-muted-foreground">Express/FastAPI have full OS access &amp; no built-in MCP/contracts</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Why TypeHuman Wins in the AI Era */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-foreground">
          Why TypeHuman Wins in the AI Era
        </h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Existing languages were designed when humans wrote 100% of the code. TypeHuman is built for teams where AI writes drafts and humans verify safety, math, and intent.
        </p>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                <th className="px-4 py-3 font-medium">AI-Era Challenge</th>
                <th className="px-4 py-3 font-mono font-semibold text-primary">TypeHuman (.th)</th>
                <th className="px-4 py-3 font-medium">Python / JS / Rust / Go</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">AI sneaks in `pip install` or network call</td>
                <td className="px-4 py-3 text-emerald-400">Blocked at compile/run unless `allow &#123; ... &#125;`</td>
                <td className="px-4 py-3 text-muted-foreground">Full OS &amp; network access by default</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">Who approved this code — AI or Human?</td>
                <td className="px-4 py-3 text-emerald-400">Ed25519 AST signature (`th sign` / `th verify`)</td>
                <td className="px-4 py-3 text-muted-foreground">No built-in AST-level human signature</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">AI writes `0.1 + 0.2` in billing logic</td>
                <td className="px-4 py-3 text-emerald-400">Exact base-10 `dec()` (`0.0` drift)</td>
                <td className="px-4 py-3 text-muted-foreground">IEEE-754 binary float drift (`+1.4e-11`)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">AI writes slow `O(n²)` nested loops</td>
                <td className="px-4 py-3 text-emerald-400">Flagged in `th graph` / `th debug` + Squirrel alert</td>
                <td className="px-4 py-3 text-muted-foreground">Silent until production timeout</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Project Case Studies */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">Production Case Studies</h2>
        <div className="grid gap-6 lg:grid-cols-3">
          {CASE_STUDIES.map((cs) => (
            <article key={cs.id} className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 space-y-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 font-mono text-xs text-primary">
                  <Cpu className="h-3.5 w-3.5" />
                  Case Study
                </div>
                <h3 className="text-lg font-semibold text-foreground">{cs.title}</h3>
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Before:</strong> {cs.before}
                </p>
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">With .th:</strong> {cs.after}
                </p>
                <div className="rounded-md border border-border bg-background px-3 py-2 font-mono text-[11px] text-emerald-400">
                  {cs.metrics}
                </div>
              </div>
              <Link
                href={`/ide?name=${encodeURIComponent(`${cs.id}.th`)}&code=${encodeURIComponent(cs.code)}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                <Code2 className="h-3.5 w-3.5" />
                Reproduce in IDE
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Honest Limitations */}
      <section className="rounded-xl border border-border bg-muted/30 p-6 space-y-3">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-amber-400">
          <ShieldAlert className="h-4 w-4" />
          Honest Limitations
        </div>
        <h2 className="text-xl font-semibold text-foreground">When NOT to Use Pure .th</h2>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>• <strong>Ultra-tight numeric loops (100M+ iterations):</strong> Pure Rust, C, or NumPy C-extensions are faster than TypeScript-backed <code>dec()</code> — that is why <code>.th</code> lets you delegate hot loops to <code>rust.call()</code> or <code>zig.run()</code>.</li>
          <li>• <strong>Subprocess bridge overhead:</strong> Spawning a cold Python or Go process adds ~20–40 ms per uncached call; batch work inside one bridge call rather than calling <code>py.run()</code> inside a tight loop.</li>
        </ul>
      </section>
    </main>
  );
}
