import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Bot, Copy } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";

export const metadata: Metadata = {
  title: "LLM & AI Agent Spec (/llm)",
  description:
    "Machine-readable TypeHuman (.th) specification for AI coding agents, LLMs, and deterministic toolchains."
};

const LLM_SPEC = `# TypeHuman (.th) — AI Agent Spec (v0.6.12)

1. Variables: x = 10 (or let/const; never var; no semicolons needed)
2. Functions: fn solve(x: float) -> float { return x * 2 }
3. Types: int, float, decimal, str, bool (never any)
4. Strictness: == is always strict; use none (never null/undefined)
5. Exact Math & Matrices: dec("0.1").add("0.2") == "0.3", matrix.mul(A, B), vector.dot(a, b)
6. Math Symbols: π (PI), τ (TAU), ∑ (sum), ∫ (integrate), ∂ (deriv), √ (sqrt), dot(a,b), ≠, ≤, ≥
7. Sandbox: allow { fs: false, net: false, exec: false }
8. Data & Web: queue(), list(), tree(), graph(), json, fs, rest.get(), api.route(), mcp.tool()
9. Polyglot: py.require([...]), py.import("math"), py.call("math.factorial", 5), py.run(...), rust.run(...), go.run(...), c.run(...), cpp.run(...), php.run(...), r.run(...), dotnet.run(...)
10. Contracts & CLI: requires(cond, msg), ensures(val, fn, msg), th <file.th>, th edit, th play, th check, th debug, th graph, th adapters, th doctor, th update, th verify`;

export default function LlmPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Docs
      </Link>

      <div className="mb-8 space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-mono text-muted-foreground">
          <Bot className="h-3.5 w-3.5" />
          AI-Ready Spec
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          LLM &amp; Agent Specification (<code>/llm</code>)
        </h1>
        <p className="text-sm text-muted-foreground">
          Point any AI model or coding agent to{" "}
          <a
            href="/llms.txt"
            className="font-mono text-foreground underline underline-offset-4"
          >
            /llms.txt
          </a>{" "}
          or this page so it writes valid, deterministic <code>.th</code> code
          on the first try.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-muted-foreground">
            llms.txt summary
          </span>
          <a
            href="/llms.txt"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-mono text-foreground hover:bg-accent"
          >
            <Copy className="h-3 w-3" />
            Raw llms.txt
          </a>
        </div>
        <ScrollArea maxHeight="max-h-96">
          <pre className="rounded-lg border border-border bg-background p-4 font-mono text-xs sm:text-[13px] text-foreground">
            <code>{LLM_SPEC}</code>
          </pre>
        </ScrollArea>
      </div>
    </main>
  );
}
