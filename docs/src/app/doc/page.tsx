"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronRight, Menu, X } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";
import { InstallTabs } from "@/components/InstallTabs";

const NAV_GROUPS = [
  {
    group: "Get Started",
    items: [
      { id: "install", label: "Installation" },
      { id: "quickstart", label: "First Program" }
    ]
  },
  {
    group: "Language & Variables",
    items: [
      { id: "variables", label: "Variables & Architecture" },
      { id: "functions", label: "Functions & Types" },
      { id: "math", label: "Exact Decimal vs Float" },
      { id: "equality", label: "Strict == & none" },
      { id: "symbols", label: "Math & Vector Symbols" }
    ]
  },
  {
    group: "Frameworks & Polyglot",
    items: [
      { id: "frameworks", label: "Lists, Queues, REST & MCP" },
      { id: "polyglot", label: "Polyglot & Namespaced use" }
    ]
  },
  {
    group: "Security & Provenance",
    items: [
      { id: "security", label: "OS Sandbox (allow)" },
      { id: "provenance", label: "Human Signing (th sign)" },
      { id: "honeypot", label: "Honeypot (trap)" }
    ]
  }
];

const ALL_SECTIONS = NAV_GROUPS.flatMap((g) => g.items);

export default function DocPage() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Mobile Sidebar Toggle */}
      <div className="mb-6 flex items-center justify-between border-b border-border pb-4 lg:hidden">
        <div className="text-xs font-mono text-muted-foreground">
          Docs <ChevronRight className="inline h-3 w-3" /> Reference
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-card-foreground"
        >
          {mobileNavOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
          Menu
        </button>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left Sidebar */}
        <aside
          className={`${
            mobileNavOpen ? "block" : "hidden"
          } lg:block lg:col-span-3`}
        >
          <div className="sticky top-20 rounded-xl border border-border bg-card p-4">
            <ScrollArea maxHeight="max-h-[75vh]">
              <nav className="space-y-5 pr-2">
                {NAV_GROUPS.map((grp) => (
                  <div key={grp.group}>
                    <div className="mb-2 px-2 text-xs font-semibold text-foreground">
                      {grp.group}
                    </div>
                    <ul className="space-y-0.5">
                      {grp.items.map((item) => (
                        <li key={item.id}>
                          <a
                            href={`#${item.id}`}
                            onClick={() => setMobileNavOpen(false)}
                            className="block rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          >
                            {item.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            </ScrollArea>
          </div>
        </aside>

        {/* Center Documentation Content */}
        <main className="min-w-0 space-y-12 lg:col-span-6">
          <div className="border-b border-border pb-6">
            <div className="mb-3 hidden items-center gap-1.5 text-xs font-mono text-muted-foreground lg:flex">
              <span>Docs</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground">Developer Guide</span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              TypeHuman (.th) Documentation
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Everything you need to install TypeHuman, understand how variables
              and memory work under the hood, and build polyglot apps, REST APIs,
              and MCP tools.
            </p>
          </div>

          {/* 1. Installation */}
          <section id="install" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              1. Installation
            </h2>
            <p className="text-sm text-muted-foreground">
              Choose your preferred package manager. For Windows or macOS,{" "}
              <strong className="text-foreground">npm / npx</strong> is the
              fastest zero-warning setup.
            </p>
            <InstallTabs />
          </section>

          {/* 2. Quickstart */}
          <section id="quickstart" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              2. Your First Program
            </h2>
            <p className="text-sm text-muted-foreground">
              Initialize a project with <code>th init</code> or create{" "}
              <code>hello.th</code> and run it directly:
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`// hello.th
print("Hello, TypeHuman!")`}</code>
            </pre>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-background p-3 font-mono text-xs text-muted-foreground">
              <code>{`th hello.th`}</code>
            </pre>
          </section>

          {/* 3. Variables & Architecture */}
          <section id="variables" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              3. Variables &amp; How They Work
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              JavaScript forces you to choose between <code>var</code>,{" "}
              <code>let</code>, and <code>const</code>. TypeHuman removes that
              guesswork while staying compatible with existing{" "}
              <code>let</code> / <code>const</code> code:
            </p>
            <div className="rounded-xl border border-border bg-card p-4 space-y-3 text-xs sm:text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-background p-3">
                  <div className="font-mono font-semibold text-foreground">
                    1. Assigned once → Inferred `const`
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <code>x = 10</code> is never reassigned, so the compiler
                    locks it as immutable (<code>const x = 10</code>).
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background p-3">
                  <div className="font-mono font-semibold text-foreground">
                    2. Reassigned → Inferred `let`
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <code>count = 0; count = count + 1</code> automatically
                    lowers to mutable <code>let count = 0</code>.
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                <strong>Why `var` is banned (`TH001`):</strong> <code>var</code>{" "}
                leaks out of blocks and causes silent hoisting bugs.{" "}
                <code>let</code> and <code>const</code> remain valid so you can
                paste existing TS/JS code effortlessly.
              </p>
            </div>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`name = "TypeHuman"   // immutable (inferred const)
score = 90           // mutable (reassigned below -> inferred let)
score = score + 10
print(name, score)`}</code>
            </pre>
          </section>

          {/* 4. Functions & Types */}
          <section id="functions" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              4. Functions &amp; Types
            </h2>
            <p className="text-sm text-muted-foreground">
              Use <code>fn</code> with clear types (<code>int</code>,{" "}
              <code>float</code>, <code>decimal</code>, <code>str</code>,{" "}
              <code>bool</code>). <code>any</code> is forbidden so builds stay
              deterministic.
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`fn momentum(mass: float, velocity: float) -> float {
  return mass * velocity
}

test "momentum works" {
  assert(momentum(10, 4.5) == 45, "Expected 45")
}`}</code>
            </pre>
          </section>

          {/* 5. Exact Math vs Float */}
          <section id="math" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              5. Exact Math (<code>decimal</code>) vs <code>float</code>
            </h2>
            <p className="text-sm text-muted-foreground">
              Hardware <code>float</code> is fast for physics/ML, but{" "}
              <code>0.1 + 0.2</code> equals <code>0.30000000000000004</code>.
              Use <code>dec(...)</code> for billing, finance, and exact math:
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`price = dec("0.1").add("0.2")
half  = dec("10").div("4")
print(price.eq("0.3"), half.toString())  // true "2.5"`}</code>
            </pre>
          </section>

          {/* 6. Strict Equality & none */}
          <section id="equality" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              6. Strict <code>==</code> &amp; <code>none</code>
            </h2>
            <p className="text-sm text-muted-foreground">
              <code>==</code> is always strict (no <code>===</code> needed).
              Use <code>none</code> instead of <code>null</code> or{" "}
              <code>undefined</code>.
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`empty = none
print("5" == 5)        // false (strict)
print(empty == none)   // true`}</code>
            </pre>
          </section>

          {/* 7. Math & Vector Symbols */}
          <section id="symbols" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              7. Math &amp; Vector Symbols
            </h2>
            <p className="text-sm text-muted-foreground">
              Write math naturally with <code>π</code>, <code>∑</code>,{" "}
              <code>∫</code>, <code>∂</code>, <code>√</code>, <code>dot</code>,{" "}
              <code>≠</code>, <code>≤</code>, <code>≥</code> — or use their
              ASCII aliases. Strings and comments are never altered.
            </p>
            <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="font-mono text-sm font-semibold text-card-foreground">
                  π · τ · ∑ · ∫ · ∂ · √ · dot · ≠ · ≤ · ≥
                </div>
                <p className="text-xs text-muted-foreground">
                  Browse and 1-click copy all symbols on the dedicated reference
                  page.
                </p>
              </div>
              <Link
                href="/symbols"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Open Symbols Palette
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {/* 8. Lists, Queues, REST APIs & MCP */}
          <section id="frameworks" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              8. Lists, Queues, REST APIs &amp; MCP Tools
            </h2>
            <p className="text-sm text-muted-foreground">
              Build data pipelines, HTTP endpoints, and AI MCP tools directly in{" "}
              <code>.th</code>:
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`allow { net: true, fs: false }

// 1. Lists & O(1) FIFO Queues
items = List(["a", "b"])
q = Queue(["job-1", "job-2"])
q.enqueue("job-3")
print("Next:", q.dequeue(), "Left:", q.size())

// 2. REST API Endpoint (requires allow { net: true })
api.route("GET", "/health", () => ({ ok: true }))
// api.serve(3000)

// 3. MCP Tool
mcp.tool("double", "Double x", (args) => args.x * 2)
print("MCP:", mcp.call("double", { x: 21 }))`}</code>
            </pre>
          </section>

          {/* 9. Polyglot & Namespaced Imports */}
          <section id="polyglot" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              9. Polyglot Plugins &amp; Namespaced <code>use</code>
            </h2>
            <p className="text-sm text-muted-foreground">
              Call Python, Rust, Go, and PHP from <code>.th</code> (requires{" "}
              <code>allow &#123; exec: true &#125;</code>), or import{" "}
              <code>.th</code> into Next.js via{" "}
              <code>th build file.th --target=ts</code>. Use namespaced imports
              to prevent symbol collisions:
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`allow { exec: true }

// Namespaced imports (zero symbol collisions)
// use math from "my-th-math"
// print(math.triple(4))

pyOut   = py.run("return sum(data['n'])", { n: [1, 2, 3] })
rustOut = rust.run("println!(\\"from rust\\");")
goOut   = go.run("fmt.Println(\\"from go\\")")
print(pyOut, rustOut, goOut)`}</code>
            </pre>
          </section>

          {/* 10. OS Sandbox */}
          <section id="security" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              10. OS Sandbox (<code>allow</code> &amp;{" "}
              <code>permissions.json</code>)
            </h2>
            <p className="text-sm text-muted-foreground">
              Every file starts locked down. Grant folder globs per file or
              centrally in <code>.typehuman/permissions.json</code>:
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`allow { fs: ["./data/*.csv", "./out/**"], net: false, exec: false }
// os.readText("./data/sales.csv") -> allowed
// os.readText("/etc/passwd")      -> CapabilityError!`}</code>
            </pre>
          </section>

          {/* 11. Human Provenance */}
          <section id="provenance" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              11. Human Provenance (<code>th sign</code> &amp;{" "}
              <code>th verify</code>)
            </h2>
            <p className="text-sm text-muted-foreground">
              Encrypt your Ed25519 key with a secret passphrase and bind
              signatures to the normalized AST hash stored in{" "}
              <code>.typehuman/sigs/</code>:
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`th keygen
th sign examples/hello.th
th verify examples/hello.th
th explain examples/hello.th`}</code>
            </pre>
          </section>

          {/* 12. Honeypot */}
          <section id="honeypot" className="scroll-mt-20 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              12. Anti-Scraping Honeypot (<code>trap</code>)
            </h2>
            <p className="text-sm text-muted-foreground">
              Detect automated extraction with decoy canary tokens and slow down
              flagged bots with SHA-256 math challenges:
            </p>
            <pre className="shadcn-scroll overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs sm:text-[13px] text-card-foreground">
              <code>{`decoy = trap.canary("th_canary")
challenge = trap.challenge(4)
print(challenge.prompt)`}</code>
            </pre>
          </section>

          {/* CTA */}
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-muted/40 p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Try TypeHuman Live
              </h3>
              <p className="text-sm text-muted-foreground">
                Run <code>.th</code> code and inspect its Knowledge Graph in
                your browser.
              </p>
            </div>
            <Link
              href="/playground"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open Playground
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </main>

        {/* Right Sidebar: On This Page */}
        <aside className="hidden xl:block xl:col-span-3">
          <div className="sticky top-20 space-y-3 border-l border-border pl-4">
            <p className="text-xs font-semibold text-foreground">
              On this page
            </p>
            <ScrollArea maxHeight="max-h-[70vh]">
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {ALL_SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="block transition-colors hover:text-foreground"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </div>
        </aside>
      </div>
    </div>
  );
}
