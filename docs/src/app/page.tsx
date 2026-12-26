import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Download,
  Gauge,
  Heart,
  Laptop,
  Lock,
  Network,
  ShieldCheck,
  Sparkles,
  Terminal
} from "lucide-react";
import { HeroTerminal } from "@/components/HeroTerminal";
import { ArchitectureGraph } from "@/components/ArchitectureGraph";
import { MigrationVectorGraph } from "@/components/MigrationVectorGraph";
import { WhyThSimulator } from "@/components/WhyThSimulator";
import { ScrollArea } from "@/components/ScrollArea";
import { MotionReveal } from "@/components/MotionReveal";
import { TourButtonAndModal } from "@/components/TourModal";
import { AnimatedBenchmarkBars } from "@/components/AnimatedBenchmarkBars";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Zero Legacy Traps",
    desc: "No var/let/const splits, no == vs ===, no null vs undefined, and no silent type coercion. Write x = 10; the compiler infers immutability."
  },
  {
    icon: Cpu,
    title: "Polyglot Adapters",
    desc: "Orchestrate Rust (native speed), Python (ML), Go, and TypeScript from one .th file—plus --json output for Java, PHP, and Go SDKs."
  },
  {
    icon: Gauge,
    title: "Time & Space Complexity",
    desc: "Static loop & allocation analysis in th graph plus live heap delta and millisecond timings in th debug."
  },
  {
    icon: Lock,
    title: "OS Capability Sandbox",
    desc: "Every file starts locked down. Sensitive filesystem, network, and exec access must be explicitly declared in allow { ... }."
  },
  {
    icon: ShieldCheck,
    title: "Unforgeable Provenance",
    desc: "AES-256 encrypted human keys + Ed25519 AST-hash signatures stored cleanly in .typehuman/ so AI cannot spoof human verification."
  },
  {
    icon: Network,
    title: "Deterministic Knowledge Graph",
    desc: "Every build emits a machine-readable graph of functions, permissions, and bridges so neither humans nor AI lose context."
  }
];

const COMPARISON_ROWS = [
  {
    feature: "Variable Declaration",
    th: "x = 10 (auto const/mut)",
    ts: "var / let / const confusion",
    py: "x = 10 (no compile check)",
    rust: "let / let mut + lifetimes"
  },
  {
    feature: "Default Math (0.1 + 0.2)",
    th: "Exact decimal (0.3)",
    ts: "0.30000000000000004",
    py: "0.30000000000000004",
    rust: "0.30000000000000004"
  },
  {
    feature: "Equality Check",
    th: "== always strict",
    ts: "== vs === traps",
    py: "== (dynamic)",
    rust: "== (strict)"
  },
  {
    feature: "Empty Value",
    th: "none (compiler-checked)",
    ts: "null AND undefined",
    py: "None (runtime crash)",
    rust: "Option<T>"
  },
  {
    feature: "Python ML + Rust Speed",
    th: "Built-in (py.run / rust.run)",
    ts: "Manual FFI / microservices",
    py: "Slow loops / GIL / C++ build",
    rust: "No native PyTorch ecosystem"
  },
  {
    feature: "OS Security & AI Provenance",
    th: "allow { ... } + th sign",
    ts: "Full OS access by default",
    py: "Full OS access by default",
    rust: "Full OS access by default"
  }
];

export default function HomePage() {
  return (
    <main>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="pointer-events-none absolute inset-0 bg-grid-subtle opacity-40 mask-[radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="min-w-0 lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-mono text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              v0.6.13 · Open Source (MIT)
            </div>
            <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.08]">
              Safe, Polyglot Code
              <br />
              for the AI Era in <span className="font-mono">.th</span>.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Write TypeScript-like syntax that blocks AI-generated code from
              touching files, network, or shell commands by default, signs
              human-reviewed files, and calls Python, Rust, Zig, or C from one
              file—with exact base-10 math.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/doc/First-Program"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/playground"
                className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
              >
                <Terminal className="h-4 w-4" />
                Try Playground
              </Link>
              <TourButtonAndModal />
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <HeroTerminal />
          </div>
        </div>
      </section>

      {/* Beat 2: The 30-Second Tour */}
      <section className="border-b border-border bg-background py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                The 30-Second Tour
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                Write clean code. Lock down permissions. Sign what you reviewed.
              </h2>
            </div>
            <Link href="/benchmarks" className="font-mono text-xs text-primary hover:underline">
              See M1 Benchmarks &amp; Case Studies →
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-5 space-y-2">
              <div className="font-mono text-xs text-primary">01 · Write</div>
              <div className="text-sm font-semibold text-foreground">Simple, familiar syntax</div>
              <pre className="rounded-lg border border-border bg-background p-3 font-mono text-xs text-foreground">
                <code>{`fn momentum(m: float, v: float) -> float {\n  return m * v\n}`}</code>
              </pre>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 space-y-2">
              <div className="font-mono text-xs text-primary">02 · Run Safely</div>
              <div className="text-sm font-semibold text-foreground">Locked down by default</div>
              <pre className="rounded-lg border border-border bg-background p-3 font-mono text-xs text-emerald-400">
                <code>{`$ th app.th\nMomentum: 45\n▷ sandbox: fs=false net=false`}</code>
              </pre>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 space-y-2">
              <div className="font-mono text-xs text-primary">03 · Sign</div>
              <div className="text-sm font-semibold text-foreground">Prove a human reviewed it</div>
              <pre className="rounded-lg border border-border bg-background p-3 font-mono text-xs text-foreground">
                <code>{`$ th verify app.th\nHUMAN_VERIFIED by yakkshit`}</code>
              </pre>
            </div>
          </div>

          {/* Beat 3: Proof, Not Promises */}
          <div className="grid gap-4 sm:grid-cols-3 pt-2">
            <Link href="/benchmarks" className="rounded-xl border border-border bg-card/60 p-4 transition-colors hover:bg-accent">
              <div className="font-mono text-2xl font-semibold text-foreground">0.0 drift</div>
              <div className="text-xs text-muted-foreground">10,000 exact-decimal ops (63.04ms M1)</div>
            </Link>
            <Link href="/benchmarks" className="rounded-xl border border-border bg-card/60 p-4 transition-colors hover:bg-accent">
              <div className="font-mono text-2xl font-semibold text-foreground">12.69ms</div>
              <div className="text-xs text-muted-foreground">100×100 matrix.mul vs 44.56ms Python</div>
            </Link>
            <Link href="/benchmarks" className="rounded-xl border border-border bg-card/60 p-4 transition-colors hover:bg-accent">
              <div className="font-mono text-2xl font-semibold text-foreground">1 file / 9 runtimes</div>
              <div className="text-xs text-muted-foreground">Python, Rust, Go, C, C++20, PHP, R, C#, TS</div>
            </Link>
          </div>

          <AnimatedBenchmarkBars />

          {/* Vector Layer Graph: How .th works under the hood */}
          <div className="pt-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                Under the Hood · Vector Layer Architecture
              </p>
              <Link href="/doc/Glossary" className="font-mono text-xs text-primary hover:underline">
                How it differs from TS/Python/Rust →
              </Link>
            </div>
            <MotionReveal>
              <ArchitectureGraph />
            </MotionReveal>
          </div>
        </div>
      </section>

      {/* Social Proof Strip */}
      <section className="border-b border-border bg-card/40 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-mono uppercase tracking-wider text-muted-foreground">
              In production at
            </span>
            <span className="rounded-full border border-border bg-background px-3 py-1 font-mono font-semibold text-foreground">
              CedzLabs
            </span>
            <span className="text-muted-foreground">
              VEGA Robotics · CareerAgent · CedzLabs Infra
            </span>
          </div>
          <p className="max-w-md text-xs italic text-muted-foreground">
            “We replaced a 4-language glue layer in VEGA with a single .th file. The sandbox caught an AI agent trying to pip install into prod before it shipped.” — Yakkshit, Founder CedzLabs
          </p>
        </div>
      </section>

      {/* Founder Story & Why This Approach */}
      <section id="story" className="border-b border-border bg-muted/20 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6 space-y-5">
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                The Story · Human First, AI Second
              </p>
              <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Stop an AI agent from silently running <span className="font-mono">pip install</span> in production.
              </h2>
              <div className="space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                <p>
                  Picture a routine AI-generated pull request: buried on line 48 is
                  an unreviewed subprocess call that pulls a package or touches
                  the network. In most languages, scripts inherit full OS access
                  by default.
                </p>
                <p>
                  In <strong className="text-foreground">TypeHuman (.th)</strong>,
                  every file blocks file, network, and shell access by default
                  using{" "}
                  <code>allow &#123; fs: false, net: false, exec: false &#125;</code>.
                  You write <strong className="text-foreground">clean TypeScript-like syntax</strong>,
                  call Python, Rust, Zig, or C when you need them, and sign
                  reviewed files with <code>th sign</code> so your team knows a
                  human checked the code.
                </p>
                <div className="rounded-xl border border-border bg-card p-4 text-xs leading-relaxed text-muted-foreground">
                  <div className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
                    Built &amp; Dogfooded at CedzLabs
                  </div>
                  Used internally at <strong className="text-foreground">CedzLabs</strong>{" "}
                  for polyglot prototyping across <strong className="text-foreground">VEGA robotics</strong>{" "}
                  pipelines and <strong className="text-foreground">CareerAgent</strong>{" "}
                  workflows where Python ML, Rust speed, and deterministic math meet.
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                Why This Approach (And Not Something Else)
              </p>
              {[
                {
                  num: "01",
                  title: "Why not just use strict TypeScript + ESLint?",
                  body: "TypeScript and ESLint are great for catching type errors. TypeHuman adds what tsc does not do: blocking file/network/shell access by default, signing human-reviewed files (th sign), and calling Python, Rust, Zig, or C without FFI boilerplate."
                },
                {
                  num: "02",
                  title: "Why not invent a closed ecosystem from scratch?",
                  body: "New languages die without libraries. TypeHuman lets you use npm, PyPI, Cargo, Go, and Composer packages through one namespace model (`use a from \"pkg\"`), with zero postinstall scripts."
                },
                {
                  num: "03",
                  title: "Why Human Verification (`th sign`) + Sandbox (`allow`)?",
                  body: "So teams can welcome AI speed without trusting AI blindly. You see exactly what a file can touch (`th explain`) and whether a human signed it (`th verify`)."
                }
              ].map((card) => (
                <div
                  key={card.num}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="mb-1 font-mono text-xs text-muted-foreground">
                    {card.num}
                  </div>
                  <h3 className="mb-1.5 text-sm font-semibold text-card-foreground">
                    {card.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why .th over TypeScript / Python / Rust */}
      <section id="why-th" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-10 max-w-2xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Why TypeHuman (.th)
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground">
            Why choose .th over TypeScript, Python, or Rust?
          </h2>
          <p className="text-muted-foreground">
            TypeScript carries legacy JavaScript coercion quirks. Python is
            ergonomic for ML but hits GIL and environment-drift tradeoffs in
            systems automation. Rust offers unmatched safety at the cost of a
            steep learning curve. <strong className="text-foreground">.th</strong>{" "}
            gives you one clean orchestration layer over all of them.
          </p>
        </div>

        <MotionReveal>
          <MigrationVectorGraph />
        </MotionReveal>

        <MotionReveal>
          <WhyThSimulator />
        </MotionReveal>

        {/* Mobile stacked cards */}
        <div className="grid gap-3 md:hidden">
          {COMPARISON_ROWS.map((row) => (
            <div key={row.feature} className="rounded-xl border border-border bg-card p-4 space-y-2 text-xs">
              <div className="font-semibold text-foreground">{row.feature}</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block font-mono text-[10px] text-muted-foreground">.th</span>
                  <span className="font-mono font-medium text-foreground">{row.th}</span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] text-muted-foreground">TypeScript</span>
                  <span className="text-muted-foreground">{row.ts}</span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] text-muted-foreground">Python</span>
                  <span className="text-muted-foreground">{row.py}</span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] text-muted-foreground">Rust</span>
                  <span className="text-muted-foreground">{row.rust}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop comparison table */}
        <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
          <ScrollArea maxHeight="max-h-[480px]">
            <table className="w-full min-w-170 border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Capability</th>
                  <th className="px-4 py-3 font-mono font-semibold text-foreground">
                    TypeHuman (.th)
                  </th>
                  <th className="px-4 py-3 font-medium">TypeScript</th>
                  <th className="px-4 py-3 font-medium">Python</th>
                  <th className="px-4 py-3 font-medium">Rust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-foreground">
                      {row.th}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{row.ts}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.py}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {row.rust}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        </div>
      </section>

      {/* Bento Architecture */}
      <section
        id="architecture"
        className="border-t border-border mx-auto max-w-6xl px-4 py-20 sm:px-6"
      >
        <div className="mb-12 max-w-2xl space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Architecture
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground">
            Built to eliminate context loss.
          </h2>
          <p className="text-muted-foreground">
            Shift cognitive load from human memory into a deterministic compiler,
            sandboxed runtime, and editor-first complexity hints.
          </p>
        </div>

        <MotionReveal>
          <ArchitectureGraph />
        </MotionReveal>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="group rounded-xl border border-border bg-card p-6 transition-colors hover:bg-accent/40"
              >
                <div className="mb-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mb-2 text-base font-semibold text-card-foreground">
                  {f.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* IDE & Desktop App (macOS + Linux) */}
      <section id="ide" className="border-y border-border bg-muted/30 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl space-y-3">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              TypeHuman IDE &amp; CLI
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground">
              Smooth install for macOS &amp; Linux.
            </h2>
            <p className="text-sm text-muted-foreground">
              The TypeHuman Desktop IDE (with built-in Time/Space complexity
              suggestor, Knowledge Graph viewer, and 1-click{" "}
              <code>th sign</code>) ships natively for macOS and Linux.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-card-foreground">
                  <Laptop className="h-4 w-4" />
                  macOS
                </div>
                <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  npm / .dmg
                </span>
              </div>
              <ScrollArea maxHeight="max-h-40">
                <pre className="rounded-lg border border-border bg-background p-4 font-mono text-xs text-foreground">
                  <code>{`# Recommended (zero Gatekeeper warnings):
npm install -g typehuman
# Or run instantly:
npx typehuman examples/hello.th`}</code>
                </pre>
              </ScrollArea>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href="https://github.com/yakkshit/TypeHuman/releases/latest/download/TypeHuman-macos-arm64.dmg"
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Download className="h-3.5 w-3.5" />
                  CLI .dmg (Installer)
                </a>
                <a
                  href="https://github.com/yakkshit/TypeHuman/releases/latest/download/TypeHuman-VSCode-macos.dmg"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <Download className="h-3.5 w-3.5" />
                  VS Code .dmg
                </a>
                <a
                  href="https://github.com/yakkshit/TypeHuman/releases/latest/download/TypeHuman-macos-arm64.dmg.sha256"
                  className="rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground"
                >
                  .sha256
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-card-foreground">
                  <Terminal className="h-4 w-4" />
                  Linux
                </div>
                <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  npm / SHA-256
                </span>
              </div>
              <ScrollArea maxHeight="max-h-40">
                <pre className="rounded-lg border border-border bg-background p-4 font-mono text-xs text-foreground">
                  <code>{`# Recommended (signed npm + PyPI):
npm install -g typehuman
# Or Python: pip install typehuman`}</code>
                </pre>
              </ScrollArea>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href="https://github.com/yakkshit/TypeHuman/releases/latest/download/th-linux-x64"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Linux Binary
                </a>
                <a
                  href="https://github.com/yakkshit/TypeHuman/releases/latest/download/th-linux-x64.sha256"
                  className="rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground"
                >
                  .sha256
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-card-foreground">
                  <Laptop className="h-4 w-4" />
                  Windows
                </div>
                <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  Windows x64 Installer + .exe
                </span>
              </div>
              <ScrollArea maxHeight="max-h-40">
                <pre className="rounded-lg border border-border bg-background p-4 font-mono text-xs text-foreground">
                  <code>{`# Guided Installer (Accept MIT License + auto PATH):
# Download TypeHuman-Setup-x64.exe below and run it, then:
th --version

# Or PowerShell portable CLI:
irm https://github.com/yakkshit/TypeHuman/releases/latest/download/th-windows-x64.exe -OutFile th.exe`}</code>
                </pre>
              </ScrollArea>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href="https://github.com/yakkshit/TypeHuman/releases/latest/download/TypeHuman-Setup-x64.exe"
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 font-mono text-xs font-medium text-primary-foreground hover:opacity-90"
                >
                  Download TypeHuman-Setup-x64.exe
                </a>
                <a
                  href="https://github.com/yakkshit/TypeHuman/releases/latest/download/th-windows-x64.exe"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground hover:bg-muted"
                >
                  Portable .exe
                </a>
                <a
                  href="https://github.com/yakkshit/TypeHuman/releases/latest/download/TypeHuman-Setup-x64.exe.sha256"
                  className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground"
                >
                  .sha256
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quickstart */}
      <section id="quickstart" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Global Ecosystem
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground">
              One core binary. Every language.
            </h2>
          </div>
          <Link
            href="/doc"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4"
          >
            Read the full step-by-step documentation
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="mb-3 font-mono text-sm font-semibold text-card-foreground">
              JavaScript / TypeScript (npx)
            </h3>
            <ScrollArea maxHeight="max-h-36">
              <pre className="rounded-lg border border-border bg-background p-4 font-mono text-xs text-foreground">
                <code>{`npx typehuman examples/hello.th
npx typehuman debug examples/phase2_polyglot.th`}</code>
              </pre>
            </ScrollArea>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="mb-3 font-mono text-sm font-semibold text-card-foreground">
              Python (pip) &amp; Java / PHP / Go (--json)
            </h3>
            <ScrollArea maxHeight="max-h-36">
              <pre className="rounded-lg border border-border bg-background p-4 font-mono text-xs text-foreground">
                <code>{`# Python (pip install typehuman)
import typehuman
print(typehuman.run("examples/hello.th"))

# Java / PHP / Go / Rust
th run --json examples/hello.th`}</code>
              </pre>
            </ScrollArea>
          </div>
        </div>

        {/* Monorepo Packages Grid */}
        <div id="packages" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              name: "typehuman (npm)",
              path: "packages/thc",
              href: "https://www.npmjs.com/package/typehuman",
              cmd: "npx typehuman examples/hello.th",
              desc: "Core compiler, test runner, Knowledge Graph & Ed25519 provenance CLI."
            },
            {
              name: "typehuman (PyPI)",
              path: "packages/py-typehuman",
              href: "https://pypi.org/project/typehuman/",
              cmd: "pip install typehuman",
              desc: "Python wrapper exposing typehuman.run(), check(), and graph()."
            },
            {
              name: "go-typehuman",
              path: "packages/go-typehuman",
              href: "https://github.com/yakkshit/TypeHuman/tree/main/packages/go-typehuman",
              cmd: "typehuman.Run(\"hello.th\")",
              desc: "Go module calling `th run --json` with typed RunResult structs."
            },
            {
              name: "java-typehuman",
              path: "packages/java-typehuman",
              href: "https://github.com/yakkshit/TypeHuman/tree/main/packages/java-typehuman",
              cmd: "TypeHuman.runJson(\"hello.th\")",
              desc: "Zero-dependency Java wrapper for JVM applications."
            },
            {
              name: "php-typehuman",
              path: "packages/php-typehuman",
              href: "https://github.com/yakkshit/TypeHuman/tree/main/packages/php-typehuman",
              cmd: "Client::runJson(\"hello.th\")",
              desc: "PSR-4 Composer library for PHP applications."
            },
            {
              name: "typehuman (Rust Crate)",
              path: "packages/rust-typehuman",
              href: "https://github.com/yakkshit/TypeHuman/tree/main/packages/rust-typehuman",
              cmd: "typehuman::run_json(\"hello.th\")",
              desc: "Inbound Rust crate to call `.th` files from existing Cargo projects."
            },
            {
              name: "vscode-typehuman",
              path: "packages/vscode-typehuman",
              href: "https://github.com/yakkshit/TypeHuman/tree/main/packages/vscode-typehuman",
              cmd: "Math + Complexity LSP",
              desc: "IDE autocomplete for O(n) hints and LaTeX-style symbols (∑, ∫, ∂, √, π)."
            }
          ].map((pkg) => (
            <a
              key={pkg.name}
              href={pkg.href}
              target="_blank"
              rel="noreferrer"
              className="block rounded-xl border border-border bg-card p-5 space-y-2 transition-colors hover:bg-accent/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold text-card-foreground">
                  {pkg.name}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {pkg.path}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {pkg.desc}
              </p>
              <div className="rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                {pkg.cmd}
              </div>
            </a>
          ))}
        </div>

        {/* Sponsor / Donate Banner */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
              <Heart className="h-4 w-4" />
              Support TypeHuman Open Source
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Donations fund compiler development, security audits, and free
              open-source tooling maintained by CedzLabs &amp; Yakkshit.
            </p>
          </div>
          <a
            href="https://www.cedzlabs.com/open-source"
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Donate at CedzLabs
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </main>
  );
}
