"use client";

import Link from "next/link";
import { useState } from "react";
import { Sparkles, X } from "lucide-react";

export function AnnouncementBar() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  return (
    <div className="border-b border-border bg-card/90 text-card-foreground">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <p className="truncate text-muted-foreground sm:text-[13px]">
            Check out the developer &amp; maintainer profile at{" "}
            <span className="font-medium text-foreground">yakkshit.com</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <a
            href="https://yakkshit.com"
            target="_blank"
            rel="noreferrer"
            className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            yakkshit.com
          </a>
          <Link
            href="/doc"
            className="hidden text-xs font-medium text-foreground transition-opacity hover:opacity-80 sm:inline"
          >
            Learn more
          </Link>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => setVisible(false)}
            className="rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
