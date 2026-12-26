"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export function CorePillarsAnimated() {
  const reduced = useReducedMotion();

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {/* Pillar 1: AI Safety (pulsing shield) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.25 }}
        className="group rounded-xl border border-border bg-card p-6 transition-colors hover:bg-accent/40"
      >
        <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-emerald-400">
          <motion.svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            animate={reduced ? undefined : { scale: [1, 1.08, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M9 12l2 2 4-4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
        </div>
        <h3 className="mb-2 text-base font-semibold text-card-foreground">
          AI Safety
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Every <code>.th</code> file blocks file reads, network requests, and shell
          commands unless <code>allow &#123;&#125;</code> permits them.
        </p>
        <Link
          href="/doc/OS-Sandbox-Allow"
          className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
        >
          Learn More <ArrowRight className="h-3 w-3" />
        </Link>
      </motion.div>

      {/* Pillar 2: Human Verification (pen signing ink trail) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.25, delay: 0.06 }}
        className="group rounded-xl border border-border bg-card p-6 transition-colors hover:bg-accent/40"
      >
        <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-primary">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
              d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <motion.path
              d="M8 16c1.5-2 2.5 1 4-1s2 1.5 4 0"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: reduced ? 0 : 1.1, ease: "easeOut" }}
            />
          </svg>
        </div>
        <h3 className="mb-2 text-base font-semibold text-card-foreground">
          Human Verification
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Sign reviewed code with <code>th sign</code> so your team knows a human
          checked the file before it ships.
        </p>
        <Link
          href="/doc/Human-Signing"
          className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
        >
          Learn More <ArrowRight className="h-3 w-3" />
        </Link>
      </motion.div>

      {/* Pillar 3: Polyglot Power (interlocking gears) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.25, delay: 0.12 }}
        className="group rounded-xl border border-border bg-card p-6 transition-colors hover:bg-accent/40"
      >
        <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-primary">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <motion.g
              style={{ originX: "9px", originY: "9px" }}
              animate={reduced ? undefined : { rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            >
              <circle cx="9" cy="9" r="3.5" stroke="currentColor" strokeWidth="1.7" />
              <path d="M9 3v2M9 13v2M3 9h2M13 9h2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </motion.g>
            <motion.g
              style={{ originX: "16.5px", originY: "16.5px" }}
              animate={reduced ? undefined : { rotate: -360 }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            >
              <circle cx="16.5" cy="16.5" r="2.8" stroke="currentColor" strokeWidth="1.7" />
              <path d="M16.5 11.5v1.5M16.5 20v1.5M11.5 16.5H13M20 16.5h1.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </motion.g>
          </svg>
        </div>
        <h3 className="mb-2 text-base font-semibold text-card-foreground">
          Polyglot Power
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Call Python, Rust, Zig, or C from one file with exact base-10 math and
          zero FFI boilerplate.
        </p>
        <Link
          href="/doc/Polyglot-and-Use"
          className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
        >
          Learn More <ArrowRight className="h-3 w-3" />
        </Link>
      </motion.div>
    </div>
  );
}
