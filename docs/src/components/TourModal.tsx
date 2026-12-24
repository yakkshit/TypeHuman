"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Code2, Compass, Gamepad2, MessageSquare, X } from "lucide-react";

const TOUR_STEPS = [
  {
    title: "1. Write One Clean File",
    desc: "TypeHuman (.th) removes var/===/null traps and gives you exact base-10 math + polyglot bridges in one syntax.",
    href: "/doc/First-Program",
    cta: "Read First Program",
    icon: BookOpen
  },
  {
    title: "2. Run & Debug in the Browser IDE",
    desc: "Create files, get instant lint + quick-fixes, inspect the live Knowledge Graph, and estimate O(n) complexity.",
    href: "/ide",
    cta: "Open In-Browser IDE",
    icon: Code2
  },
  {
    title: "3. Master Real Project Missions",
    desc: "Practice locking AI sandboxes, fixing float drift, optimizing O(n²) loops, and signing ASTs in /play.",
    href: "/play",
    cta: "Try Mastery Missions",
    icon: Gamepad2
  },
  {
    title: "4. Verify Benchmarks & Case Studies",
    desc: "Inspect real Apple M1 timings, VEGA Robotics, CareerAgent, and honest limitations on /benchmarks.",
    href: "/benchmarks",
    cta: "View Benchmarks",
    icon: Compass
  },
  {
    title: "5. Join Discussions & Issues",
    desc: "Vote on RFCs, browse live GitHub Issues and Discussions, and read engineering write-ups.",
    href: "/community",
    cta: "Visit Community",
    icon: MessageSquare
  }
];

export function TourButtonAndModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const current = TOUR_STEPS[step];
  const Icon = current.icon;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStep(0);
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-sm font-medium text-card-foreground transition-colors hover:bg-accent"
      >
        Take the 60-Second Tour
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-primary">
                60-Second Tour · Step {step + 1} of {TOUR_STEPS.length}
              </span>
              <button
                type="button"
                aria-label="Close tour"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-xl font-semibold text-foreground">{current.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{current.desc}</p>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <Link
                href={current.href}
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-primary hover:underline"
              >
                {current.cta}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <div className="flex items-center gap-2">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s - 1)}
                    className="rounded-md border border-border bg-background px-3 py-1.5 text-xs text-foreground"
                  >
                    Back
                  </button>
                )}
                {step < TOUR_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s + 1)}
                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                  >
                    Finish
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
