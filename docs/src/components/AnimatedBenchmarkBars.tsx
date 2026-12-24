"use client";

import { motion } from "framer-motion";

interface BarGroup {
  label: string;
  unit: string;
  note?: string;
  items: Array<{
    name: string;
    value: number;
    pct: number;
    highlight: boolean;
  }>;
}

const PERF_BARS: BarGroup[] = [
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
    note: "Python float is faster but drifts (+1.4e-11). .th dec() is exact.",
    items: [
      { name: "TypeHuman dec() (zero drift)", value: 63.04, pct: 100, highlight: true },
      { name: "Python float (drifts +1.4e-11)", value: 0.55, pct: 4, highlight: false }
    ]
  },
  {
    label: "1,000,000 Integer Sum: Rust vs Go vs Python vs .th",
    unit: "ms (Apple M1, lower is faster)",
    note: "Function-scoped JIT lowering (.th fn) hits 0.33ms, and ∑(1..1M) lowers to O(1) arithmetic (0.21ms).",
    items: [
      { name: "Rust (-O native)", value: 0.01, pct: 2, highlight: false },
      { name: "TypeHuman ∑(1..1M) O(1)", value: 0.21, pct: 3, highlight: true },
      { name: "TypeHuman (.th JIT fn)", value: 0.33, pct: 4, highlight: true },
      { name: "Go (native binary)", value: 0.36, pct: 5, highlight: false },
      { name: "Python 3.11 (C range sum)", value: 8.23, pct: 100, highlight: false }
    ]
  }
];

export function AnimatedBenchmarkBars() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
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
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${item.pct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.55, ease: "easeOut" }}
                    className={`h-full rounded-full ${item.highlight ? "bg-primary" : "bg-muted-foreground/50"}`}
                  />
                </div>
              </div>
            ))}
          </div>
          {group.note && (
            <p className="font-mono text-[11px] text-amber-400">{group.note}</p>
          )}
        </div>
      ))}
    </div>
  );
}
