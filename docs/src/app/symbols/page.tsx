import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SymbolPalette } from "@/components/SymbolPalette";

export const metadata: Metadata = {
  title: "Math & Vector Symbols (/symbols)",
  description:
    "Click-to-copy TypeHuman (.th) math, calculus, vector, and comparison symbols with ASCII aliases."
};

export default function SymbolsPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/doc"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Docs
        </Link>
        <Link
          href="/playground"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-foreground underline underline-offset-4"
        >
          Try in Playground
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mb-8 space-y-2 border-b border-border pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Reference
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Math &amp; Vector Symbols
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Click any symbol below to copy it straight into your <code>.th</code>{" "}
          file. Every Unicode symbol also has an ASCII alias so your code works
          on any keyboard, font, or terminal.
        </p>
      </div>

      <SymbolPalette />

      <div className="mt-10 rounded-xl border border-border bg-card p-6 space-y-3">
        <h2 className="text-base font-semibold text-card-foreground">
          Example Usage
        </h2>
        <pre className="shadcn-scroll overflow-x-auto rounded-lg border border-border bg-background p-4 font-mono text-xs sm:text-[13px] text-foreground">
          <code>{`fn circleArea(r: float) -> float {
  return π * r * r
}

total = ∑([1, 2, 3, 4])
area  = ∫((x: float) => x * x, 0, 3)
slope = ∂((x: float) => x * x, 3)
root  = √(16)
v     = dot([1, 2], [3, 4])

print(circleArea(5), total, area, slope, root, v)`}</code>
        </pre>
      </div>
    </main>
  );
}
