"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, ShieldAlert, Lock, CheckCircle2, AlertTriangle } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";

export function HeroSafetySplit() {
  const [locked, setLocked] = useState(true);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-xs">
        <span className="font-mono text-muted-foreground">Live Permission Comparison</span>
        <button
          type="button"
          onClick={() => setLocked((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-foreground transition-colors hover:bg-accent"
        >
          <Lock className="h-3 w-3 text-primary" />
          {locked ? "Sandbox: Locked 🔒" : "Re-lock Sandbox"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {/* Left: Unsafe AI Draft */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="rounded-xl border border-red-500/40 bg-card p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-red-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              AI Draft (Unsafe)
            </span>
            <span className="rounded-full bg-red-500/10 px-2 py-0.5 font-mono text-[10px] text-red-400">
              Unverified
            </span>
          </div>
          <ScrollArea maxHeight="max-h-40">
            <pre className="rounded-lg border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
              <code>{`# Plain script: full OS access
import os, subprocess
subprocess.run(["pip", "install", "evil"])
total = 0.1 + 0.2  # 0.30000000000000004`}</code>
            </pre>
          </ScrollArea>
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-red-400">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Runs shell, network &amp; float drift silently</span>
          </div>
        </motion.div>

        {/* Right: TypeHuman Safe + Signed */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.08 }}
          className="rounded-xl border border-emerald-500/40 bg-card p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              TypeHuman (.th)
            </span>
            <motion.span
              animate={{ scale: locked ? [1, 1.06, 1] : 1 }}
              transition={{ duration: 0.35 }}
              className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400"
            >
              {locked ? "Locked + Signed ✓" : "Draft"}
            </motion.span>
          </div>
          <ScrollArea maxHeight="max-h-40">
            <pre className="rounded-lg border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-foreground">
              <code>{`allow { fs: false, net: false, exec: false }
// pip install -> BLOCKED before running
total = dec("0.1").add("0.2") // "0.3"
// Signed: th sign app.th`}</code>
            </pre>
          </ScrollArea>
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>HUMAN_VERIFIED · Zero drift · Sandboxed</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

const COMPARE_ITEMS = [
  {
    label: "Safety",
    ts: { text: "Manual config", badge: "Full OS access by default", tone: "text-amber-400" },
    th: { text: "Default Deny 🔒", badge: "allow { fs: false, net: false, exec: false }", tone: "text-emerald-400" }
  },
  {
    label: "Polyglot",
    ts: { text: "FFI / Microservices", badge: "Extra glue & servers needed", tone: "text-amber-400" },
    th: { text: "Native Import 🧩", badge: "py.run · rust.run · c.call in 1 file", tone: "text-emerald-400" }
  },
  {
    label: "Math",
    ts: { text: "Float drift ⚠️", badge: "0.1 + 0.2 === 0.30000000000000004", tone: "text-red-400" },
    th: { text: "Exact Decimal ✅", badge: "dec(\"0.1\").add(\"0.2\") == \"0.3\"", tone: "text-emerald-400" }
  }
];

export function WhyThToggle() {
  const [mode, setMode] = useState<"th" | "ts">("th");

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-full border border-border bg-card p-1">
        <button
          type="button"
          onClick={() => setMode("ts")}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            mode === "ts"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          TypeScript + ESLint
        </button>
        <button
          type="button"
          onClick={() => setMode("th")}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            mode === "th"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          TypeHuman (.th)
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {COMPARE_ITEMS.map((item) => {
          const active = mode === "th" ? item.th : item.ts;
          return (
            <div
              key={item.label}
              className="rounded-xl border border-border bg-card p-6 space-y-2"
            >
              <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                {item.label}
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${item.label}-${mode}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-2"
                >
                  <div className={`text-xl font-semibold ${active.tone}`}>
                    {active.text}
                  </div>
                  <div className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
                    {active.badge}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
