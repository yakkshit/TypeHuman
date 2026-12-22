"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

const SYMBOLS = [
  { symbol: "π", alias: "PI", desc: "3.14159..." },
  { symbol: "τ", alias: "TAU", desc: "2π (6.28318...)" },
  { symbol: "∞", alias: "INF", desc: "Infinity" },
  { symbol: "∑([1,2,3])", alias: "sum([1,2,3])", desc: "Summation" },
  { symbol: "∫((x) => x*x, 0, 3)", alias: "integrate(...)", desc: "Definite integral" },
  { symbol: "∂((x) => x*x, 3)", alias: "deriv(...)", desc: "Derivative at x" },
  { symbol: "√(16)", alias: "sqrt(16)", desc: "Square root" },
  { symbol: "dot([1,2], [3,4])", alias: "dot(a, b)", desc: "Vector dot product" },
  { symbol: "≠", alias: "!=", desc: "Not equal" },
  { symbol: "≤", alias: "<=", desc: "Less or equal" },
  { symbol: "≥", alias: ">=", desc: "Greater or equal" }
];

export function SymbolPalette() {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  function copy(text: string, idx: number) {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1200);
  }

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {SYMBOLS.map((item, idx) => (
        <button
          key={item.symbol}
          type="button"
          onClick={() => copy(item.symbol, idx)}
          className="flex items-center justify-between rounded-lg border border-border bg-background p-3 text-left transition-colors hover:bg-accent"
        >
          <div className="min-w-0 pr-2">
            <div className="truncate font-mono text-sm font-semibold text-foreground">
              {item.symbol}
            </div>
            <div className="truncate text-[11px] text-muted-foreground">
              {item.desc} · alias: <code>{item.alias}</code>
            </div>
          </div>
          <span className="shrink-0 text-muted-foreground">
            {copiedIdx === idx ? (
              <Check className="h-3.5 w-3.5 text-foreground" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
