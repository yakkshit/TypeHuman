"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Gauge,
  Lock,
  Package,
  Play,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Terminal
} from "lucide-react";

interface Mission {
  id: string;
  number: number;
  title: string;
  badge: string;
  xp: number;
  category: string;
  problem: string;
  goal: string;
  hint: string;
  starterCode: string;
  verify: (code: string) => { passed: boolean; feedback: string; metric: string };
}

const MISSIONS: Mission[] = [
  {
    id: "sandbox-audit",
    number: 1,
    title: "Block an Unverified AI Sandbox Leak",
    badge: "Sandbox Guardian",
    xp: 100,
    category: "Security · allow { ... }",
    problem:
      "An AI-generated script tries to read local secrets with os.readText() and call rest.get(), but its allow manifest is wide open (`fs: true, net: true, exec: true`). Lock it down so it only reads from `./data` and blocks network & exec.",
    goal: 'Set `fs: "./data"`, `net: false`, and `exec: false` in the `allow` block.',
    hint: 'Update the top block to: allow { fs: "./data", net: false, exec: false }',
    starterCode: `allow { fs: true, net: true, exec: true }

report = os.readText("./data/summary.txt")
print("Loaded:", report)`,
    verify: (code) => {
      const hasScopedFs = /fs\s*:\s*["']\.\/data["']/.test(code);
      const netFalse = /net\s*:\s*false/.test(code);
      const execFalse = /exec\s*:\s*false/.test(code);
      if (hasScopedFs && netFalse && execFalse) {
        return {
          passed: true,
          feedback: "Sandbox locked! Network & subprocess execution are denied, and filesystem access is scoped strictly to ./data.",
          metric: "Risk reduced: 3 OS vectors → 1 scoped directory"
        };
      }
      return {
        passed: false,
        feedback: 'Still exposed: ensure fs: "./data", net: false, and exec: false are all set in allow { ... }.',
        metric: "Audit status: UNSAFE"
      };
    }
  },
  {
    id: "exact-math",
    number: 2,
    title: "Eliminate Billing Drift with Exact Decimals",
    badge: "Zero-Drift Engineer",
    xp: 120,
    category: "Precision · dec()",
    problem:
      "Your checkout function uses IEEE-754 floats (`0.1 + 0.2`), producing `0.30000000000000004` and failing the strict `==` audit. Fix it using `dec()` and add a `requires()` contract.",
    goal: 'Replace `0.1 + 0.2` with `dec("0.1").add("0.2")` and add `requires(qty > 0, ...)` inside `charge`.',
    hint: 'Use dec("0.1").add("0.2") and requires(qty > 0, "qty must be positive")',
    starterCode: `allow { fs: false, net: false }

fn charge(qty: int) -> float {
  total = 0.1 + 0.2
  return total
}

print("Check:", charge(1) == 0.3)`,
    verify: (code) => {
      const usesDec = /dec\(\s*["']0\.1["']\s*\)\.add\(\s*["']0\.2["']\s*\)/.test(code);
      const usesRequires = /requires\s*\(/.test(code);
      if (usesDec && usesRequires) {
        return {
          passed: true,
          feedback: 'Exact base-10 arithmetic verified: dec("0.1").add("0.2") == "0.3" with contract guard!',
          metric: "Float drift: 0.00000000000000004 → 0.0"
        };
      }
      return {
        passed: false,
        feedback: 'Make sure you use dec("0.1").add("0.2") AND include a requires(...) contract.',
        metric: "Drift detected"
      };
    }
  },
  {
    id: "complexity-opt",
    number: 3,
    title: "Turn O(n²) Nested Loops into O(n)",
    badge: "O(n) Optimizer",
    xp: 150,
    category: "Performance · th debug",
    problem:
      "A nested `for` loop inside `sumScores` triggers a Squirrel `O(n²)` complexity warning in `th debug`. Replace the nested loop with a single linear pass or built-in `∑(scores)`.",
    goal: "Remove the nested loop so only 0 or 1 loop remains, and use `∑(scores)` or `sum(scores)`.",
    hint: "Replace the nested loops with: total = ∑(scores)",
    starterCode: `allow { fs: false, net: false }

fn sumScores(scores: list) -> float {
  total = 0
  for (i of scores) {
    for (j of scores) {
      total = total + i
    }
  }
  return total
}`,
    verify: (code) => {
      const loopCount = (code.match(/\b(for|while)\b/g) || []).length;
      const usesSum = /(∑|sum)\s*\(/.test(code);
      if (loopCount <= 1 && usesSum) {
        return {
          passed: true,
          feedback: "Optimized from O(n²) to O(n)! For 100,000 items, that cuts operations from 10B down to 100k.",
          metric: "Complexity: O(n²) → O(n)"
        };
      }
      return {
        passed: false,
        feedback: "Remove the nested loop and compute the result with ∑(scores) or sum(scores).",
        metric: `Loops detected: ${loopCount}`
      };
    }
  },
  {
    id: "human-provenance",
    number: 4,
    title: "Sign & Verify Human Provenance",
    badge: "Human Signer",
    xp: 150,
    category: "Trust · th sign",
    problem:
      "Before merging an AI-assisted `.th` file to `main`, your CI gate requires a human Ed25519 signature over the canonical AST hash. Write the 3-step CLI sequence to generate a key, sign `app.th`, and verify it.",
    goal: "Include `th keygen`, `th sign app.th`, and `th verify app.th` (or `th explain app.th`).",
    hint: "Run th keygen, then th sign app.th, then th verify app.th",
    starterCode: `# Run the 3 provenance commands for app.th:
th check app.th`,
    verify: (code) => {
      const hasKeygen = /\bth\s+keygen\b/.test(code);
      const hasSign = /\bth\s+sign\s+app\.th\b/.test(code);
      const hasVerify = /\bth\s+(verify|explain)\s+app\.th\b/.test(code);
      if (hasKeygen && hasSign && hasVerify) {
        return {
          passed: true,
          feedback: "Provenance verified! `app.th` transitions from AI_UNVERIFIED to HUMAN_VERIFIED via Ed25519 AST-hash signing.",
          metric: "Status: HUMAN_VERIFIED"
        };
      }
      return {
        passed: false,
        feedback: "Include all 3 commands: `th keygen`, `th sign app.th`, and `th verify app.th`.",
        metric: "Status: AI_UNVERIFIED"
      };
    }
  },
  {
    id: "publish-package",
    number: 5,
    title: "Compile & Publish a Reusable .th Package",
    badge: "Package Publisher",
    xp: 180,
    category: "Distribution · th build",
    problem:
      "You built a deterministic tax module `tax.th`. Compile it to a TypeScript package target and publish it so any Next.js or Node project can `npm install` it.",
    goal: "Write the build command `th build tax.th --target=ts` and `npm publish`.",
    hint: "th build tax.th --target=ts && npm publish --access public",
    starterCode: `# Compile tax.th to TypeScript and publish:
th check tax.th`,
    verify: (code) => {
      const hasBuild = /\bth\s+build\s+tax\.th\s+--target=ts(x)?\b/.test(code);
      const hasPublish = /\bnpm\s+publish\b/.test(code);
      if (hasBuild && hasPublish) {
        return {
          passed: true,
          feedback: "Package ready! Compiled deterministic .th logic to TypeScript and published to npm.",
          metric: "Target: .th.ts + npm"
        };
      }
      return {
        passed: false,
        feedback: "Include `th build tax.th --target=ts` and `npm publish`.",
        metric: "Not yet packaged"
      };
    }
  }
];

export default function PlayPage() {
  const [activeId, setActiveId] = useState(MISSIONS[0].id);
  const [codes, setCodes] = useState<Record<string, string>>(() =>
    Object.fromEntries(MISSIONS.map((m) => [m.id, m.starterCode]))
  );
  const [completed, setCompleted] = useState<string[]>([]);
  const [result, setResult] = useState<{ passed: boolean; feedback: string; metric: string } | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem("th_mastery_completed") || "[]");
      if (Array.isArray(saved)) setCompleted(saved);
    } catch {
      // ignore
    }
  }, []);

  const mission = MISSIONS.find((m) => m.id === activeId) ?? MISSIONS[0];
  const currentCode = codes[mission.id] ?? mission.starterCode;

  const totalXp = useMemo(
    () => MISSIONS.filter((m) => completed.includes(m.id)).reduce((acc, m) => acc + m.xp, 0),
    [completed]
  );

  function runCheck() {
    const res = mission.verify(currentCode);
    setResult(res);
    if (res.passed && !completed.includes(mission.id)) {
      const next = [...completed, mission.id];
      setCompleted(next);
      try {
        window.localStorage.setItem("th_mastery_completed", JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  }

  function resetMission() {
    setCodes((prev) => ({ ...prev, [mission.id]: mission.starterCode }));
    setResult(null);
    setShowHint(false);
  }

  function shareProgress() {
    const badges = MISSIONS.filter((m) => completed.includes(m.id))
      .map((m) => m.badge)
      .join(", ");
    const text = `I just earned ${totalXp} XP mastering TypeHuman (.th) — ${completed.length}/${MISSIONS.length} engineering missions (${badges || "in progress"}) at https://typehuman.cedzlabs.com/play`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/community"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Community
        </Link>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-foreground">
            <Award className="h-3.5 w-3.5 text-primary" />
            {totalXp} XP · {completed.length}/{MISSIONS.length} Missions
          </span>
          <button
            type="button"
            onClick={shareProgress}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-muted-foreground hover:text-foreground"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Badge
          </button>
        </div>
      </div>

      <div className="mb-8 border-b border-border pb-6">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Gamified Project Mastery · CLI: <code>th play</code>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Learn TypeHuman by Fixing Real Project Problems
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Each mission teaches a practical skill you use in real <code>.th</code> projects: locking down AI sandboxes, eliminating float drift, optimizing <code>O(n²)</code> loops, signing ASTs with <code>th sign</code>, and publishing packages.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Mission Selector */}
        <aside className="space-y-2.5 lg:col-span-4">
          {MISSIONS.map((m) => {
            const done = completed.includes(m.id);
            const active = m.id === mission.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setActiveId(m.id);
                  setResult(null);
                  setShowHint(false);
                }}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? "border-primary bg-card"
                    : "border-border bg-card/60 hover:bg-accent/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
                  <span>
                    Mission {m.number} · {m.category}
                  </span>
                  <span className={done ? "text-emerald-400" : "text-primary"}>
                    {done ? "✓ Completed" : `+${m.xp} XP`}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">{m.title}</span>
                  {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right Interactive Mission Workbench */}
        <section className="space-y-5 lg:col-span-8">
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-primary">
                Mission {mission.number} · Badge: {mission.badge}
              </span>
              <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                +{mission.xp} XP
              </span>
            </div>

            <h2 className="text-xl font-semibold text-foreground">{mission.title}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{mission.problem}</p>

            <div className="rounded-lg border border-border bg-background p-3 text-xs">
              <span className="font-mono font-semibold text-foreground">Objective: </span>
              <span className="text-muted-foreground">{mission.goal}</span>
            </div>

            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5" />
                  mission_{mission.number}.th
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="rounded px-2 py-0.5 text-[11px] hover:bg-accent hover:text-foreground"
                  >
                    {showHint ? "Hide Hint" : "Show Hint"}
                  </button>
                  <button
                    type="button"
                    onClick={resetMission}
                    className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] hover:bg-accent hover:text-foreground"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              </div>

              <textarea
                aria-label="Mission code editor"
                value={currentCode}
                onChange={(e) =>
                  setCodes((prev) => ({ ...prev, [mission.id]: e.target.value }))
                }
                rows={8}
                spellCheck={false}
                className="w-full resize-y bg-background p-4 font-mono text-xs leading-relaxed text-foreground outline-none sm:text-[13px]"
              />
            </div>

            {showHint && (
              <div className="rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs text-muted-foreground">
                Hint: <span className="text-foreground">{mission.hint}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={runCheck}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Play className="h-3.5 w-3.5" />
                  Verify Solution
                </button>
                <Link
                  href={`/ide?name=${encodeURIComponent(`mission_${mission.number}.th`)}&code=${encodeURIComponent(currentCode)}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-medium text-foreground hover:bg-accent"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Open in IDE
                </Link>
              </div>

              {mission.number < MISSIONS.length && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(MISSIONS[mission.number].id);
                    setResult(null);
                    setShowHint(false);
                  }}
                  className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
                >
                  Next Mission
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {result && (
              <div
                aria-live="polite"
                className={`rounded-xl border p-4 text-xs space-y-1 ${
                  result.passed
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                }`}
              >
                <div className="font-mono font-semibold">
                  {result.passed ? "✓ MISSION PASSED" : "✗ NEEDS WORK"} · {result.metric}
                </div>
                <p>{result.feedback}</p>
              </div>
            )}
          </div>

          {/* Earned Badges Summary */}
          <div className="grid gap-3 sm:grid-cols-5">
            {MISSIONS.map((m) => {
              const unlocked = completed.includes(m.id);
              const Icon =
                m.number === 1
                  ? Lock
                  : m.number === 2
                    ? Sparkles
                    : m.number === 3
                      ? Gauge
                      : m.number === 4
                        ? ShieldCheck
                        : Package;
              return (
                <div
                  key={m.id}
                  className={`rounded-xl border p-3 text-center space-y-1.5 ${
                    unlocked ? "border-emerald-500/40 bg-card" : "border-border bg-card/40 opacity-60"
                  }`}
                >
                  <Icon className={`mx-auto h-4 w-4 ${unlocked ? "text-emerald-400" : "text-muted-foreground"}`} />
                  <div className="font-mono text-[11px] font-medium text-foreground">{m.badge}</div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
