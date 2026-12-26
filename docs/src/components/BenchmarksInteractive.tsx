"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Play, Info, Cpu, ArrowRight } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";

type Status = "pass" | "na" | "fail";

interface AuditRow {
  check: string;
  tooltip: string;
  th: Status;
  js: Status;
  py: Status;
  rust: Status;
}

const AUDIT_ROWS: AuditRow[] = [
  {
    check: "0.1 + 0.2 == 0.3",
    tooltip: "TypeHuman uses dec() base-10 arithmetic by default instead of IEEE-754 binary floats.",
    th: "pass",
    js: "fail",
    py: "fail",
    rust: "fail"
  },
  {
    check: "10,000 invoice ops (0.0 drift)",
    tooltip: "Accumulated rounding error after 10,000 tax/billing operations.",
    th: "pass",
    js: "fail",
    py: "fail",
    rust: "fail"
  },
  {
    check: "Blocks unauthorized file/net/exec by default",
    tooltip: "Files start locked down unless allow { fs, net, exec } explicitly grants access.",
    th: "pass",
    js: "fail",
    py: "fail",
    rust: "fail"
  },
  {
    check: "Built-in human signature (th sign)",
    tooltip: "Ed25519 signature bound to the AST so teams know a human reviewed the code.",
    th: "pass",
    js: "na",
    py: "na",
    rust: "na"
  },
  {
    check: "Call Python/Rust/C in one file",
    tooltip: "Use py.run(), rust.run(), zig.run(), and c.call() directly without FFI boilerplate.",
    th: "pass",
    js: "na",
    py: "na",
    rust: "na"
  }
];

function StatusBadge({ status }: { status: Status }) {
  if (status === "pass") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs text-emerald-400">
        🟢 Pass
      </span>
    );
  }
  if (status === "na") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
        ⚪ N/A
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-0.5 font-mono text-xs text-red-400">
      🔴 Fail
    </span>
  );
}

const CHART_GROUPS = [
  {
    title: "100×100 Matrix Multiply",
    subtitle: "Lower is faster (Apple M1)",
    takeaway: "TypeHuman (.th) runs ~3.5× faster than pure Python loops.",
    playgroundCode: `allow { fs: false, net: false }\nA = [[1, 2], [3, 4]]\nB = [[5, 6], [7, 8]]\nprint("A * B =", matrix.mul(A, B))`,
    bars: [
      { label: "TypeHuman (.th)", ms: 12.69, note: "12.69 ms", color: "bg-primary" },
      { label: "Python 3.11", ms: 44.56, note: "44.56 ms", color: "bg-muted-foreground/50" }
    ]
  },
  {
    title: "10k Ledger Ops (Precision vs Speed)",
    subtitle: "Exact base-10 math vs IEEE-754 float",
    takeaway: "TypeHuman trades ~60ms for zero financial drift (+0.0 vs +1.4e-11).",
    playgroundCode: `allow { fs: false, net: false }\ntotal = dec("0.1").add("0.2")\nprint("Exact 0.1 + 0.2 =", total.toString())`,
    bars: [
      { label: "Python Float (drifts +1.4e-11)", ms: 0.55, note: "0.55 ms ⚠️ drift", color: "bg-amber-400" },
      { label: "TypeHuman dec() (0.0 drift)", ms: 63.04, note: "63.04 ms ✅ exact", color: "bg-emerald-400" }
    ]
  },
  {
    title: "1,000,000 Integer Sum",
    subtitle: "Why .th delegates raw CPU loops to Rust/Go",
    takeaway: "Rust & Go win raw CPU loops — .th calls rust.run() & zig.run() when needed.",
    playgroundCode: `allow { fs: false, net: false }\n// O(1) closed-form range sum in .th\nprint("Sum 1..1,000,000 =", ∑(1..1000000))`,
    bars: [
      { label: "Rust (-O native)", ms: 0.01, note: "0.01 ms", color: "bg-emerald-400" },
      { label: "Go (native)", ms: 0.36, note: "0.36 ms", color: "bg-emerald-400/80" },
      { label: "Python 3.11 (C sum)", ms: 8.23, note: "8.23 ms", color: "bg-muted-foreground/60" },
      { label: "TypeHuman (.th loop)", ms: 31.88, note: "31.88 ms", color: "bg-primary" }
    ]
  }
];

export function BenchmarksInteractive() {
  return (
    <div className="space-y-14">
      {/* Correctness & Safety Audit */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-foreground">
          Correctness &amp; Safety Audit
        </h2>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <ScrollArea maxHeight="max-h-[420px]">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                <th className="px-4 py-3 font-medium">Check (hover info)</th>
                <th className="px-4 py-3 font-mono font-semibold text-foreground">.th</th>
                <th className="px-4 py-3 font-medium">JS / TS</th>
                <th className="px-4 py-3 font-medium">Python</th>
                <th className="px-4 py-3 font-medium">Rust (f64)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {AUDIT_ROWS.map((row) => (
                <tr key={row.check}>
                  <td className="px-4 py-3 font-medium text-foreground">
                    <span className="inline-flex items-center gap-2" title={row.tooltip}>
                      {row.check}
                      <Info className="h-3.5 w-3.5 text-muted-foreground" />
                    </span>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={row.th} /></td>
                  <td className="px-4 py-3"><StatusBadge status={row.js} /></td>
                  <td className="px-4 py-3"><StatusBadge status={row.py} /></td>
                  <td className="px-4 py-3"><StatusBadge status={row.rust} /></td>
                </tr>
              ))}
            </tbody>
            </table>
          </ScrollArea>
        </div>
      </section>

      {/* Performance Visualization */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold text-foreground">
          Measured Performance &amp; Tradeoffs
        </h2>
        <div className="grid gap-6 lg:grid-cols-3">
          {CHART_GROUPS.map((group) => {
            const maxMs = Math.max(...group.bars.map((b) => b.ms), 1);
            return (
              <div
                key={group.title}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 space-y-5"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{group.title}</h3>
                    <p className="text-xs text-muted-foreground">{group.subtitle}</p>
                  </div>

                  <div className="space-y-3">
                    {group.bars.map((bar) => {
                      const pct = Math.max(4, Math.round((bar.ms / maxMs) * 100));
                      return (
                        <div key={bar.label} className="space-y-1">
                          <div className="flex justify-between font-mono text-xs">
                            <span className="text-foreground">{bar.label}</span>
                            <span className="text-muted-foreground">{bar.note}</span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${pct}%` }}
                              viewport={{ once: true }}
                              transition={{ duration: 0.45, ease: "easeOut" }}
                              className={`h-full rounded-full ${bar.color}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-lg border border-border bg-background p-3 text-xs text-muted-foreground">
                    <strong className="text-foreground">Key Takeaway:</strong> {group.takeaway}
                  </div>
                </div>

                <Link
                  href={`/playground?code=${encodeURIComponent(group.playgroundCode)}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 font-mono text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <Play className="h-3.5 w-3.5 text-primary" />
                  Run This Benchmark
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Choosing the Right Tool */}
      <section className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Choosing the Right Tool
          </p>
          <h2 className="text-2xl font-semibold text-foreground">
            When to use TypeHuman vs Rust vs Python
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-border bg-background p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Cpu className="h-3.5 w-3.5" />
              Need raw CPU speed?
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              Use Rust / C / Zig
            </div>
            <p className="text-xs text-muted-foreground">
              Or call them directly from <code>.th</code> via <code>rust.run()</code> and <code>c.call()</code>.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Cpu className="h-3.5 w-3.5" />
              Need ML training?
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              Use Python / PyTorch
            </div>
            <p className="text-xs text-muted-foreground">
              Or isolate PyPI packages inside <code>.th</code> via <code>py.require()</code>.
            </p>
          </div>

          <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-xs text-primary">
              <Cpu className="h-3.5 w-3.5" />
              Need safe AI code + exact math?
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <ArrowRight className="h-4 w-4 text-primary" />
              Use TypeHuman (.th) ✅
            </div>
            <p className="text-xs text-muted-foreground">
              Default-deny <code>allow &#123;&#125;</code> sandbox, <code>th sign</code> provenance, and <code>dec()</code>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
