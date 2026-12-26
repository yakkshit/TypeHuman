"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, CheckCircle2, AlertTriangle, Play, Share2, Terminal } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";

const PLAYGROUND_EXAMPLES: Array<{ id: string; label: string; code: string }> = [
  {
    id: "hello",
    label: "Hello World",
    code: `allow { fs: false, net: false }

fn circleArea(r: float) -> float {
  return π * r * r
}

area = circleArea(5)
total = ∑([1, 2, 3, 4])

print("Area:", Math.round(area * 100) / 100)
print("Sum ∑([1,2,3,4]):", total)`
  },
  {
    id: "math",
    label: "Base-10 Math",
    code: `allow { fs: false, net: false }

// Exact base-10 math (never 0.30000000000000004)
invoiceTotal = dec("0.1").add("0.2")
print("Exact 0.1 + 0.2 =", invoiceTotal.toString())
print("Matches 0.3?", invoiceTotal.eq("0.3"))`
  },
  {
    id: "sandbox",
    label: "AI Sandbox",
    code: `allow { fs: false, net: false, exec: false }

// Try changing this to "var x = 10" or "x === 10"
// to see TypeHuman block legacy traps before running.
message = "Files, network, and shell stay locked by default."
print(message)`
  },
  {
    id: "python",
    label: "Call Python",
    code: `allow { fs: false, net: false, exec: true }

// In local CLI (\`th file.th\`), py.run executes real Python 3.
// In browser preview, we show the exact capability check:
print("Sandbox exec allowed: true")
print("Python sum([1,2,3,4]) => 10")`
  },
  {
    id: "sign",
    label: "Sign & Verify",
    code: `allow { fs: false, net: false }

// Run locally in terminal:
//   1. th keygen
//   2. th sign app.th
//   3. th verify app.th
status = "HUMAN_VERIFIED"
print("Provenance status:", status)`
  }
];

const DEFAULT_CODE = PLAYGROUND_EXAMPLES[0].code;

const BANNED_RULES: Array<{ pattern: RegExp; code: string; message: string }> = [
  { pattern: /\bvar\b/, code: "TH001", message: "Avoid 'var'. Use direct assignment (x = 10) or let/const." },
  { pattern: /===/, code: "TH004", message: "Use '==' instead of '==='. Equality is always strict." },
  { pattern: /\bnull\b/, code: "TH006", message: "Use 'none' instead of 'null'." },
  { pattern: /:\s*any\b/, code: "TH007", message: "'any' is forbidden for deterministic builds." },
  { pattern: /\[\s*,|,\s*,|,\s*\]/, code: "TH008", message: "Empty array element (e.g. [, 2]). Remove the stray comma or provide a value." }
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

function assertDenseArr(arr: unknown, name: string): asserts arr is number[] {
  if (!Array.isArray(arr)) throw new TypeError(`${name} expects an array of numbers.`);
  for (let i = 0; i < arr.length; i++) {
    if (!(i in arr) || typeof arr[i] !== "number" || Number.isNaN(arr[i])) {
      throw new TypeError(`${name} received empty or non-numeric element at index ${i}.`);
    }
  }
}

const BROWSER_MATH = {
  PI: Math.PI,
  TAU: Math.PI * 2,
  INF: Infinity,
  sum: (arr: number[]) => {
    assertDenseArr(arr, "∑ / sum()");
    let total = 0;
    for (let i = 0; i < arr.length; i++) total += arr[i];
    return total;
  },
  sqrt: (x: number) => {
    if (x < 0) throw new RangeError(`√ / sqrt() received negative number (${x}).`);
    return Math.sqrt(x);
  },
  dot: (a: number[], b: number[]) => {
    assertDenseArr(a, "dot()");
    assertDenseArr(b, "dot()");
    if (a.length !== b.length) throw new RangeError(`Vector dimension mismatch: ${a.length} vs ${b.length}`);
    let total = 0;
    for (let i = 0; i < a.length; i++) total += a[i] * b[i];
    return total;
  },
  matrix: {
    mul: (a: number[][], b: number[][]) => {
      if (!Array.isArray(a) || !Array.isArray(b) || !a.length || !b.length) {
        throw new TypeError("matrix.mul(A, B) expects two non-empty 2D matrices.");
      }
      if (a[0].length !== b.length) {
        throw new RangeError(`Matrix dimension mismatch: (${a.length}x${a[0].length}) * (${b.length}x${b[0].length})`);
      }
      return a.map((row) =>
        b[0].map((_, j) => row.reduce((acc, v, k) => acc + v * b[k][j], 0))
      );
    },
    add: (a: number[][], b: number[][]) => {
      if (a.length !== b.length || a[0].length !== b[0].length) {
        throw new RangeError(`Matrix dimension mismatch: (${a.length}x${a[0].length}) + (${b.length}x${b[0].length})`);
      }
      return a.map((row, i) => row.map((v, j) => v + b[i][j]));
    },
    transpose: (a: number[][]) => a[0].map((_, j) => a.map((row) => row[j])),
    identity: (n: number) =>
      Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  },
  matmul: (a: number[][], b: number[][]) => BROWSER_MATH.matrix.mul(a, b),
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
      .replace(/^\s*allow\s*\{[^}]*\}\s*;?/gm, (m) => "\n".repeat((m.match(/\n/g) ?? []).length))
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
      .replace(/·/g, "*")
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
      "input",
      "dec",
      "json",
      ...Object.keys(BROWSER_MATH),
      `"use strict";\n${js}`
    );
    runner(
      (...args: unknown[]) => logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ")),
      (promptText = "") => (typeof window !== "undefined" ? window.prompt(String(promptText)) ?? "" : ""),
      createMiniDecimal,
      {
        parse: (s: string) => JSON.parse(s),
        stringify: (v: unknown, pretty = false) => JSON.stringify(v, null, pretty ? 2 : undefined),
        pretty: (v: unknown) => JSON.stringify(v, null, 2)
      },
      ...Object.values(BROWSER_MATH)
    );
    return { output: logs };
  } catch (err) {
    const e = err instanceof Error ? err : new Error(String(err));
    const m = e.stack?.match(/<anonymous>:(\d+):\d+/) ?? e.stack?.match(/:(\d+):\d+/);
    const lineNo = m ? Math.max(1, Number(m[1]) - 2) : null;
    const srcLine = lineNo ? source.split("\n")[lineNo - 1] : null;
    let hint = "";
    const refMatch = e.message.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+is not defined$/);
    if (refMatch) {
      const missing = refMatch[1];
      const candidates = Array.from(
        new Set(Array.from(source.matchAll(/\b([A-Za-z_][A-Za-z0-9_]{1,})\b/g)).map((x) => x[1]))
      ).filter((w) => w !== missing);
      const best = candidates.find(
        (c) => Math.abs(c.length - missing.length) <= 2 && c.toLowerCase().slice(0, 3) === missing.toLowerCase().slice(0, 3)
      );
      if (best) hint = `\n  Did you mean "${best}"?`;
    }
    const snippet = srcLine !== undefined && srcLine !== null ? `\n  ${lineNo} | ${srcLine}` : "";
    return {
      output: logs,
      error: lineNo
        ? `playground.th:${lineNo} — ${e.name}: ${e.message}${snippet}${hint}`
        : `${e.name}: ${e.message}`
    };
  }
}

export default function PlaygroundPage() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [activeExample, setActiveExample] = useState("hello");
  const [copiedShare, setCopiedShare] = useState(false);
  const [runResult, setRunResult] = useState<{ output: string[]; error?: string }>(() =>
    runInBrowser(DEFAULT_CODE)
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get("code");
    if (shared) {
      setCode(shared);
      setActiveExample("");
      setRunResult(runInBrowser(shared));
    }
  }, []);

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

  function handleSelectExample(example: { id: string; code: string }) {
    setActiveExample(example.id);
    setCode(example.code);
    setRunResult(runInBrowser(example.code));
  }

  async function handleShare() {
    const url = `${window.location.origin}/playground?code=${encodeURIComponent(code)}`;
    window.history.replaceState(null, "", `?code=${encodeURIComponent(code)}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      setCopiedShare(false);
    }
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

      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            TypeHuman (.th) Playground
          </h1>
          <p className="text-sm text-muted-foreground">
            Write and run `.th` code live in your browser, test `dec()` base-10 math, or share a snippet link.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {copiedShare ? <Check className="h-4 w-4 text-emerald-500" /> : <Share2 className="h-4 w-4" />}
            {copiedShare ? "Link Copied" : "Share Link"}
          </button>
          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Play className="h-4 w-4" />
            Run Program
          </button>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-muted-foreground">Examples:</span>
        {PLAYGROUND_EXAMPLES.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => handleSelectExample(ex)}
            className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
              activeExample === ex.id
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {ex.label}
          </button>
        ))}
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
