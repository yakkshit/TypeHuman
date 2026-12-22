"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, AlertTriangle, Play, Terminal } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";

const DEFAULT_CODE = `allow { fs: false, net: false }

fn circleArea(r: float) -> float {
  return π * r * r
}

area = circleArea(5)
total = ∑([1, 2, 3, 4])
integral = ∫((x) => x * x, 0, 3)

print("Area:", area)
print("Sum ∑([1,2,3,4]):", total)
print("∫ x² dx [0..3]:", Math.round(integral * 100) / 100)`;

const BANNED_RULES: Array<{ pattern: RegExp; code: string; message: string }> = [
  { pattern: /\bvar\b/, code: "TH001", message: "Avoid 'var'. Use direct assignment (x = 10) or let/const." },
  { pattern: /===/, code: "TH004", message: "Use '==' instead of '==='. Equality is always strict." },
  { pattern: /\bnull\b/, code: "TH006", message: "Use 'none' instead of 'null'." },
  { pattern: /:\s*any\b/, code: "TH007", message: "'any' is forbidden for deterministic builds." }
];

function createMiniDecimal(val: string | number) {
  const toScaled = (v: string | number) => Math.round(Number(v) * 1e9);
  const current = toScaled(val);
  return {
    add: (other: string | number) => createMiniDecimal((current + toScaled(other)) / 1e9),
    eq: (other: string | number) => current === toScaled(other),
    toString: () => String(current / 1e9)
  };
}

const BROWSER_MATH = {
  PI: Math.PI,
  TAU: Math.PI * 2,
  INF: Infinity,
  sum: (arr: number[]) => arr.reduce((a, b) => a + b, 0),
  sqrt: (x: number) => {
    if (x < 0) throw new RangeError(`√ / sqrt() received negative number (${x}).`);
    return Math.sqrt(x);
  },
  dot: (a: number[], b: number[]) => {
    if (a.length !== b.length) throw new RangeError(`Vector dimension mismatch: ${a.length} vs ${b.length}`);
    return a.reduce((acc, v, i) => acc + v * b[i], 0);
  },
  integrate: (fn: (x: number) => number, a: number, b: number) => {
    if (a === b) return 0;
    const n = 1000;
    const h = (b - a) / n;
    let total = fn(a) + fn(b);
    for (let i = 1; i < n; i++) total += (i % 2 === 0 ? 2 : 4) * fn(a + i * h);
    return (total * h) / 3;
  },
  deriv: (fn: (x: number) => number, x: number) => (fn(x + 1e-6) - fn(x - 1e-6)) / 2e-6
};

function runInBrowser(source: string): { output: string[]; error?: string } {
  const logs: string[] = [];
  if (/\b(py|rust|go)\.run\s*\(/.test(source)) {
    return {
      output: [],
      error:
        "Polyglot bridges (py.run / rust.run / go.run) require native OS execution. Run locally with: th <file.th>"
    };
  }
  try {
    const saved: string[] = [];
    const masked = source
      .replace(/^\s*allow\s*\{[^}]*\}\s*;?/gm, "")
      .replace(
        /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g,
        (m) => {
          saved.push(m);
          return `__TH_LIT_${saved.length - 1}__`;
        }
      );

    let js = masked
      .replace(/≠/g, "!==")
      .replace(/≤/g, "<=")
      .replace(/≥/g, ">=")
      .replace(/∑\s*\(/g, "sum(")
      .replace(/∫\s*\(/g, "integrate(")
      .replace(/∂\s*\(/g, "deriv(")
      .replace(/√\s*\(/g, "sqrt(")
      .replace(/(?<![A-Za-z0-9_])π(?![A-Za-z0-9_])/g, "PI")
      .replace(/(?<![A-Za-z0-9_])τ(?![A-Za-z0-9_])/g, "TAU")
      .replace(/(?<![A-Za-z0-9_])∞(?![A-Za-z0-9_])/g, "INF")
      .replace(/\bnone\b/g, "null")
      .replace(/==/g, "===")
      .replace(/!=/g, "!==")
      .replace(
        /\bfn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*(?:->\s*[A-Za-z_][A-Za-z0-9_]*)?\s*\{/g,
        (_m, name: string, params: string) => {
          const cleanParams = params
            .split(",")
            .map((p) => p.split(":")[0].trim())
            .filter(Boolean)
            .join(", ");
          return `function ${name}(${cleanParams}) {`;
        }
      )
      .replace(/^(\s*)(?!let\b|const\b|var\b)([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)/gm, "$1var $2 =")
      .replace(/__TH_LIT_(\d+)__/g, (_m, i) => saved[Number(i)] ?? "");

    const runner = new Function(
      "print",
      "dec",
      ...Object.keys(BROWSER_MATH),
      `"use strict";\n${js}`
    );
    runner(
      (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(" ")),
      createMiniDecimal,
      ...Object.values(BROWSER_MATH)
    );
    return { output: logs };
  } catch (err) {
    return {
      output: logs,
      error: err instanceof Error ? err.message : String(err)
    };
  }
}

export default function PlaygroundPage() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [runResult, setRunResult] = useState<{ output: string[]; error?: string }>(() =>
    runInBrowser(DEFAULT_CODE)
  );

  const diagnostics = BANNED_RULES.filter((r) => r.pattern.test(code));
  const fns = Array.from(code.matchAll(/\bfn\s+([A-Za-z_][A-Za-z0-9_]*)/g)).map(
    (m) => m[1]
  );
  const hasLoop = /\b(for|while)\b/.test(code);

  function handleRun() {
    if (diagnostics.length > 0) {
      setRunResult({
        output: [],
        error: `Fix ${diagnostics[0].code}: ${diagnostics[0].message}`
      });
      return;
    }
    setRunResult(runInBrowser(code));
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Docs
      </Link>

      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            TypeHuman (.th) Playground
          </h1>
          <p className="text-sm text-muted-foreground">
            Write and run `.th` code live in your browser (supports{" "}
            <code>fn</code>, <code>π</code>, <code>∑</code>, <code>∫</code>,{" "}
            <code>∂</code>, <code>√</code>, <code>dot</code>, <code>dec()</code>,
            and <code>print()</code>).
          </p>
        </div>
        <button
          type="button"
          onClick={handleRun}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Play className="h-4 w-4" />
          Run Program
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-2 font-mono text-xs text-muted-foreground">
              <span>playground.th</span>
              <span>Click Run Program →</span>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={13}
              className="shadcn-scroll w-full resize-y bg-transparent p-4 font-mono text-sm text-card-foreground outline-none"
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-2 font-mono text-xs text-muted-foreground">
              <Terminal className="h-3.5 w-3.5" />
              Console Output
            </div>
            <ScrollArea maxHeight="max-h-44" className="p-4 font-mono text-xs">
              {runResult.error ? (
                <div className="text-red-500">{runResult.error}</div>
              ) : runResult.output.length === 0 ? (
                <div className="text-muted-foreground">(no output yet)</div>
              ) : (
                <pre className="text-foreground">
                  <code>{runResult.output.join("\n")}</code>
                </pre>
              )}
            </ScrollArea>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-card-foreground">
              {diagnostics.length === 0 ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-foreground" />
                  <span>OK — Clean .th Code</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-foreground" />
                  <span>Diagnostics ({diagnostics.length})</span>
                </>
              )}
            </div>

            {diagnostics.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No legacy traps detected.
              </p>
            ) : (
              <ul className="space-y-2 text-xs text-muted-foreground">
                {diagnostics.map((d) => (
                  <li
                    key={d.code}
                    className="rounded-md border border-border bg-background p-2.5"
                  >
                    <span className="font-mono font-semibold text-foreground">
                      [{d.code}]
                    </span>{" "}
                    {d.message}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-card-foreground">
              Live Knowledge Graph &amp; Complexity
            </h3>
            <div className="space-y-2 font-mono text-xs text-muted-foreground">
              <div className="flex justify-between border-b border-border pb-2">
                <span>Functions</span>
                <span className="text-foreground">{fns.join(", ") || "(none)"}</span>
              </div>
              <div className="flex justify-between border-b border-border pb-2">
                <span>Estimated Time</span>
                <span className="text-foreground">{hasLoop ? "O(n)" : "O(1)"}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Space</span>
                <span className="text-foreground">O(1)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
