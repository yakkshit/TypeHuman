"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

type CursorState = "default" | "lock" | "link";

export function SquirrelCursor() {
  const prefersReducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [state, setState] = useState<CursorState>("default");

  useEffect(() => {
    if (prefersReducedMotion) return;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-cursor='lock'], pre, code")) {
        setState("lock");
      } else if (target.closest("a, button")) {
        setState("link");
      } else {
        setState("default");
      }
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [prefersReducedMotion]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-50 hidden md:block"
      style={{ willChange: "transform" }}
      animate={{
        x: pos.x + 14,
        y: pos.y + 14,
        scale: state === "link" ? 1.15 : 1,
        rotate: state === "link" ? -6 : 0
      }}
      transition={{ type: "spring", stiffness: 500, damping: 32, mass: 0.4 }}
    >
      <div className="flex items-center gap-1 rounded-full border border-border/80 bg-card/90 px-2 py-1 shadow-sm backdrop-blur-xs">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          className="text-primary"
        >
          {/* Compact squirrel silhouette */}
          <path
            d="M17 17c2.5 0 4-2 4-5.5C21 8 18.5 6 16 6c-1.2 0-2 .6-2.5 1.5C12.5 6.5 11 6 9.5 6 7 6 5 8 5 10.5c0 1.4.6 2.6 1.5 3.5L5 19h5l1.5-2h3L16 19h3l-2-2z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="9.5" r="0.8" fill="currentColor" />
        </svg>
        {state === "lock" && (
          <span className="font-mono text-[10px] text-emerald-400">🛡️</span>
        )}
        {state === "link" && (
          <span className="font-mono text-[10px] text-primary">→</span>
        )}
      </div>
    </motion.div>
  );
}
