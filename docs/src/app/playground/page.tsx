"use client";

import Link from "next/link";
import { useState } from "react";

const DEFAULT_CODE = `allow { fs: false, net: false }

fn momentum(mass: float, velocity: float) -> float {
  return mass * velocity
}

p = momentum(10, 4.5)
print("Momentum:", p)`;

const BANNED_RULES: Array<{ pattern: RegExp; code: string; message: string }> = [
  { pattern: /\bvar\b/, code: "TH001", message: "Avoid 'var'. Assign directly (x = 10)." },
  { pattern: /\blet\b/, code: "TH002", message: "Avoid 'let'. Assign directly (x = 10)." },
  { pattern: /\bconst\b/, code: "TH003", message: "Avoid 'const'. Compiler infers immutability." },
  { pattern: /===/, code: "TH004", message: "Use '==' instead of '==='. Equality is always strict." },
  { pattern: /\bnull\b/, code: "TH006", message: "Use 'none' instead of 'null'." },
  { pattern: /:\s*any\b/, code: "TH007", message: "'any' is forbidden for deterministic builds." }
];

export default function PlaygroundPage() {
  const [code, setCode] = useState(DEFAULT_CODE);

  const diagnostics = BANNED_RULES.filter((r) => r.pattern.test(code));
  const fns = Array.from(code.matchAll(/\bfn\s+([A-Za-z_][A-Za-z0-9_]*)/g)).map(
    (m) => m[1]
  );

  return (
    <main>
      <p>
        <Link href="/" style={{ color: "var(--accent)" }}>
          ← Back to Docs
        </Link>
      </p>
      <h1>TypeHuman (.th) Playground</h1>
      <p className="lead">
        Test TypeHuman rules live in your browser (try typing <code>let</code>,{" "}
        <code>var</code>, or <code>===</code> to see instant checks).
      </p>

      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
        rows={11}
        style={{
          width: "100%",
          background: "var(--surface)",
          color: "var(--text)",
          border: "1px solid var(--border)",
          borderRadius: "8px",
          padding: "1rem",
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: "0.95rem"
        }}
      />

      <div className="card" style={{ marginTop: "1rem" }}>
        <h3>
          {diagnostics.length === 0 ? "OK — Clean .th Code" : "Diagnostics"}
        </h3>
        {diagnostics.length === 0 ? (
          <p>
            Functions detected: <code>{fns.join(", ") || "(none)"}</code>
          </p>
        ) : (
          <ul>
            {diagnostics.map((d) => (
              <li key={d.code}>
                <strong>[{d.code}]</strong> {d.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
