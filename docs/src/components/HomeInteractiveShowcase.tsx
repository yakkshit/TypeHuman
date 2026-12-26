"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ShieldCheck, ShieldAlert, Lock, Unlock, CheckCircle2, AlertTriangle, Puzzle, Ruler } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";

export function HeroSafetySplit() {
  const [locked, setLocked] = useState(true);
  const reduced = useReducedMotion();

  return (
    <div className="space-y-3" data-cursor="lock">
      <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-xs">
        <span className="font-mono text-muted-foreground">
          {locked ? "TypeHuman Shield Active" : "Unprotected AI Draft"}
        </span>
        <button
          type="button"
          onClick={() => setLocked((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-foreground transition-colors hover:bg-accent"
        >
          {locked ? (
            <Lock className="h-3 w-3 text-emerald-400" />
          ) : (
            <Unlock className="h-3 w-3 text-red-400" />
          )}
          {locked ? "Sandbox: Locked 🔒" : "Lock Sandbox"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {/* Left: Chaotic Unsafe AI Draft */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="relative overflow-hidden rounded-xl border border-red-500/40 bg-card p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-red-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              AI Draft (Unsafe)
            </span>
            <motion.span
              animate={reduced ? undefined : { opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="rounded-full bg-red-500/10 px-2 py-0.5 font-mono text-[10px] text-red-400"
            >
              Unverified
            </motion.span>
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
            <span>Shell, network &amp; float drift exposed</span>
          </div>
        </motion.div>

        {/* Right: TypeHuman Shield Lock Transformation */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{
            opacity: 1,
            y: 0,
            borderColor: locked ? "rgba(16, 185, 129, 0.5)" : "rgba(245, 158, 11, 0.4)"
          }}
          transition={{ duration: 0.25, delay: 0.08 }}
          className="relative overflow-hidden rounded-xl border bg-card p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              TypeHuman (.th)
            </span>
            <motion.span
              key={String(locked)}
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                locked
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-amber-500/10 text-amber-400"
              }`}
            >
              {locked ? "Locked + Signed ✓" : "Unlocked Draft"}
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

export function WhyThToggle() {
  const [mode, setMode] = useState<"th" | "ts">("th");
  const isTh = mode === "th";

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-full border border-border bg-card p-1">
        <button
          type="button"
          onClick={() => setMode("ts")}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            !isTh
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
            isTh
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          TypeHuman (.th)
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* 1. Safety: Open Padlock -> Locked Vault */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Safety
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`safety-${mode}`}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 360, damping: 22 }}
              className="space-y-2.5"
            >
              <div className={`flex items-center gap-2 text-xl font-semibold ${isTh ? "text-emerald-400" : "text-amber-400"}`}>
                {isTh ? <Lock className="h-5 w-5" /> : <Unlock className="h-5 w-5" />}
                <span>{isTh ? "Default Deny" : "Manual config"}</span>
              </div>
              <div className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
                {isTh ? "allow { fs: false, net: false, exec: false }" : "Full OS & network access by default"}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 2. Polyglot: Tangled Wires -> Clean Puzzle Snap */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Polyglot
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`polyglot-${mode}`}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 360, damping: 22 }}
              className="space-y-2.5"
            >
              <div className={`flex items-center gap-2 text-xl font-semibold ${isTh ? "text-emerald-400" : "text-amber-400"}`}>
                {isTh ? (
                  <Puzzle className="h-5 w-5" />
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M4 8c4 8 6-8 10 0s4-6 6 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    <path d="M4 16c4-6 8 6 12-2s2 4 4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                )}
                <span>{isTh ? "Native Import" : "FFI / Microservices"}</span>
              </div>
              <div className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
                {isTh ? "py.run · rust.run · c.call in 1 file" : "Extra glue & servers needed"}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 3. Math: Wavy Drift Line -> Straight Ruler */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Math
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`math-${mode}`}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 360, damping: 22 }}
              className="space-y-2.5"
            >
              <div className={`flex items-center gap-2 text-xl font-semibold ${isTh ? "text-emerald-400" : "text-red-400"}`}>
                {isTh ? (
                  <Ruler className="h-5 w-5" />
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path d="M3 12q3-5 6 0t6 0t6 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                )}
                <span>{isTh ? "Exact Decimal" : "Float drift"}</span>
              </div>
              <div className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
                {isTh ? "dec(\"0.1\").add(\"0.2\") == \"0.3\"" : "0.1 + 0.2 === 0.30000000000000004"}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
