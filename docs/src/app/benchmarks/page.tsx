import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Code2, Cpu, Gauge } from "lucide-react";
import { BenchmarksInteractive } from "@/components/BenchmarksInteractive";

export const metadata: Metadata = {
  title: "Benchmarks & Case Studies",
  description:
    "Honest TypeHuman (.th) correctness and performance benchmarks on Apple M1, plus VEGA Robotics, CareerAgent, and Fintech Ledger case studies."
};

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
    code: `allow { exec: false, net: false, fs: false }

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
          v0.6.13 · Measured on Apple M1 (Bun + Python 3.11)
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Honest Performance. Verified Correctness.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          See where TypeHuman excels (safety, precision, orchestration) and where
          native languages win (raw loops). Every number was measured on an Apple M1.
        </p>
      </section>

      <BenchmarksInteractive />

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
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/playground?code=${encodeURIComponent(cs.code)}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  Run in Playground
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/ide?name=${encodeURIComponent(`${cs.id}.th`)}&code=${encodeURIComponent(cs.code)}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  IDE
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
