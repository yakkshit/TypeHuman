"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ExternalLink,
  MessageSquare,
  Shield,
  Sparkles,
  Cpu,
  Gamepad2,
  Globe,
  MessagesSquare
} from "lucide-react";
import type { GitHubDiscussion, GitHubIssue } from "@/lib/communityData";

const COMPLETED_CHECKLIST = [
  { done: true, label: "allow { fs, net, exec } Capability Sandbox + Glob Paths" },
  { done: true, label: "Exact Base-10 Decimal Math (dec()) + Matrix/Vector Operators (a * b)" },
  { done: true, label: "9 Polyglot Bridges (py, rust, go, c, cpp, php, r, dotnet, zig) with .import() & .call()" },
  { done: true, label: "Design-by-Contract (requires / ensures) & Per-Function Effects (needs)" },
  { done: true, label: "Visual BTree.render(), Tree.render(), Graph.render() & Bounded table({ offset: 254 })" },
  { done: true, label: "Bounded trace(), memo(), watch() Thresholds, stop(), time()" },
  { done: true, label: "parallel() + Compile-Time Data-Race Detector (TH022)" },
  { done: true, label: "Human-Readable ML Weight Inspector (inspectWeights) & 1B-Point Rust+Python Demo" },
  { done: true, label: "or stop(...), 1..10 Ranges, repeat N times, & Python def Hint (TH023)" },
  { done: true, label: "th play Arcade (Snake, Tetris, Snakes & Ladders, Polyglot Race) + /play Browser" },
  { done: true, label: "HTML/REST/MCP Server (api.route, mcp.tool) & Next.js --target=tsx" },
  { done: true, label: "Visual Safe Pointers (p -> target), |> Pipe, when(), unless, db.query() & --ai-trace" }
];

const ML_WEIGHTS = [
  { label: "trend_slope", weight: 0.5754, pct: 92, status: "ACTIVE" },
  { label: "bias_gate", weight: 0.312, pct: 54, status: "ACTIVE" },
  { label: "decay_dampener", weight: -0.184, pct: 32, status: "ACTIVE" },
  { label: "noise_neuron", weight: 0.0002, pct: 2, status: "DEAD (prunable)" }
];

export function CommunityClient({
  initialIssues,
  initialDiscussions
}: {
  initialIssues: GitHubIssue[];
  initialDiscussions: GitHubDiscussion[];
}) {
  const [issues, setIssues] = useState<GitHubIssue[]>(initialIssues);
  const [filter, setFilter] = useState<"all" | "open" | "closed">("all");

  useEffect(() => {
    fetch("https://api.github.com/repos/yakkshit/TypeHuman/issues?state=all&per_page=20")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Array<GitHubIssue & { pull_request?: unknown }> | null) => {
        if (Array.isArray(data)) {
          setIssues(data.filter((item) => !("pull_request" in item)));
        }
      })
      .catch(() => {});
  }, []);

  const visibleIssues = issues.filter((i) => filter === "all" || i.state === filter);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6"
      >
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
            <MessageSquare className="h-3.5 w-3.5" />
            Community · Discussions · Live Issues · Engineering Blog
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            TypeHuman (<code>.th</code>) Community &amp; Engineering Blog
          </h1>
          <p className="text-sm text-muted-foreground">
            Live GitHub Discussions, open &amp; resolved Issues, engineering write-ups, and the developer Arcade.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="https://github.com/yakkshit/TypeHuman/discussions"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Join Discussions
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="https://github.com/yakkshit/TypeHuman/issues/new/choose"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-xs font-medium text-foreground"
          >
            Open Issue
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </motion.div>

      {/* Live GitHub Discussions */}
      <section className="mb-10 rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <MessagesSquare className="h-4 w-4 text-primary" />
            GitHub Discussions
          </div>
          <a
            href="https://github.com/yakkshit/TypeHuman/discussions/new/choose"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            Start a discussion
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {initialDiscussions.length === 0 ? (
          <p className="font-mono text-xs text-muted-foreground">
            No discussions fetched yet —{" "}
            <a
              href="https://github.com/yakkshit/TypeHuman/discussions"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-foreground"
            >
              browse GitHub Discussions
            </a>
            .
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {initialDiscussions.map((disc) => (
              <a
                key={disc.id}
                href={disc.url}
                target="_blank"
                rel="noreferrer"
                className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-background p-4 transition-colors hover:border-primary/50"
              >
                <div className="text-sm font-medium text-foreground">{disc.title}</div>
                <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                  <span>@{disc.author}</span>
                  <span>{disc.updated}</span>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Engineering Blogs */}
      <section className="mb-12 grid gap-6 lg:grid-cols-2">
        {/* Blog 1: ML Weight Interpretability */}
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-xl border border-border bg-card p-6 space-y-4"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-primary">
            <Cpu className="h-4 w-4" />
            Blog · ML Interpretability
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            Why Did My Model End Up With Weight <code>0.5754</code>?
          </h2>
          <p className="text-sm text-muted-foreground">
            After backpropagation, raw arrays like <code>[0.5754, 0.312, -0.184, 0.0002]</code> look like a black box. In <code>.th</code>, <code>inspectWeights()</code> pairs math norms (<code>√∑w²</code>) with human labels so you can spot dead neurons and prune safely:
          </p>
          <div className="space-y-2.5 rounded-lg border border-border bg-background p-4">
            {ML_WEIGHTS.map((w) => (
              <div key={w.label} className="space-y-1">
                <div className="flex justify-between font-mono text-xs">
                  <span className="text-foreground">
                    {w.label} ({w.weight})
                  </span>
                  <span className={w.status.startsWith("DEAD") ? "text-amber-500" : "text-emerald-500"}>
                    {w.status}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${w.status.startsWith("DEAD") ? "bg-amber-500" : "bg-emerald-500"}`}
                    style={{ width: `${w.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.article>

        {/* Blog 2: HTML & Web Adapter Speed */}
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-xl border border-border bg-card p-6 space-y-4"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-primary">
            <Globe className="h-4 w-4" />
            Blog · Web &amp; HTML Adapter
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            Fast Full-Stack HTML, REST &amp; MCP in One File
          </h2>
          <p className="text-sm text-muted-foreground">
            <code>api.route()</code> serves HTML directly (no heavy framework boot) alongside JSON REST endpoints and AI-agent MCP tools—or compiles to Next.js Client Components with <code>th build --target=tsx</code>.
          </p>
          <pre className="shadcn-scroll overflow-x-auto rounded-lg border border-border bg-background p-4 font-mono text-xs text-foreground">
            <code>{`allow { fs: "./", net: true }

api.route("GET", "/", () => os.readText("public/index.html"))
api.route("GET", "/api/health", () => ({ ok: true }))
api.serve(8080)`}</code>
          </pre>
        </motion.article>

        {/* Blog 3: Security Features */}
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-xl border border-border bg-card p-6 space-y-3"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-emerald-500">
            <Shield className="h-4 w-4" />
            Security Architecture
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            6 Built-In Security &amp; Reliability Layers
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• <strong>Capability Sandbox:</strong> <code>allow &#123; fs, net, exec &#125;</code> denies OS access by default.</li>
            <li>• <strong>Per-Function Effects:</strong> <code>needs("net")</code> fails compile check <code>TH020</code> if disallowed.</li>
            <li>• <strong>Live Contracts:</strong> <code>requires()</code> &amp; <code>ensures()</code> with zero <code>--unproved</code> bypass.</li>
            <li>• <strong>Race Detector (<code>TH022</code>):</strong> Blocks shared write→read hazards in <code>parallel()</code>.</li>
            <li>• <strong>Ed25519 Provenance:</strong> <code>th sign</code> requires interactive human TTY + passphrase.</li>
            <li>• <strong>AI Honeypot:</strong> <code>@typehuman/honeypot</code> traps unauthorized scrapers with PoW math.</li>
          </ul>
        </motion.article>

        {/* Blog 4: Fun & Viral Features + Arcade */}
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-xl border border-border bg-card p-6 space-y-3"
        >
          <div className="flex items-center gap-2 font-mono text-xs text-amber-500">
            <Gamepad2 className="h-4 w-4" />
            Fun &amp; Developer-First DX
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            Learning Without Boring Boilerplate
          </h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• <strong><code>th play</code> &amp; <Link href="/play" className="underline">/play Arcade</Link>:</strong> Snake, Tetris, Snakes &amp; Ladders &amp; Polyglot Race built from your AST.</li>
            <li>• <strong>Squirrel Complexity Alerts:</strong> Animates in terminal when a loop hits <code>O(n^2)</code>+ complexity.</li>
            <li>• <strong>Hamster Spinner:</strong> Animated registry check during <code>th update</code>.</li>
            <li>• <strong>Visual Trees &amp; Graphs:</strong> <code>BTree.render()</code>, <code>Tree.render()</code>, <code>Graph.render()</code>.</li>
            <li>• <strong>Plain English Sugar:</strong> <code>1..10</code> ranges, <code>repeat 3 times</code>, and <code>or stop(...)</code>.</li>
          </ul>
        </motion.article>
      </section>

      {/* Feature Checklist + Live GitHub Issues */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="rounded-xl border border-border bg-card p-6 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Language Feature Checklist
          </div>
          <ul className="space-y-2.5">
            {COMPLETED_CHECKLIST.map((item) => (
              <li key={item.label} className="flex items-start gap-2.5 text-sm">
                {item.done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span className={item.done ? "text-foreground" : "text-muted-foreground"}>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-border bg-card p-6 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Live GitHub Issues &amp; Resolutions
            </span>
            <div className="flex gap-1.5">
              {(["all", "open", "closed"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilter(st)}
                  className={`rounded px-2.5 py-1 font-mono text-xs ${
                    filter === st
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background text-muted-foreground"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {visibleIssues.length === 0 ? (
              <p className="font-mono text-xs text-muted-foreground">
                Loading issues from GitHub (or view directly at github.com/yakkshit/TypeHuman/issues)...
              </p>
            ) : (
              visibleIssues.map((iss) => (
                <a
                  key={iss.number}
                  href={iss.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background p-3 transition-colors hover:border-primary/50"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs text-foreground">
                      #{iss.number} · {iss.title}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {iss.labels.map((l) => (
                        <span
                          key={l.name}
                          className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          {l.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                      iss.state === "open"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-purple-500/15 text-purple-400"
                    }`}
                  >
                    {iss.state}
                  </span>
                </a>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
