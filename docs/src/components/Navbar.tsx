"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Moon, Sun, Terminal, ArrowUpRight, Heart } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CommandSearch } from "@/components/CommandSearch";
import { ShareWithAgent } from "@/components/ShareWithAgent";

export function Navbar() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const saved = window.localStorage.getItem("th-theme");
    if (saved === "light") setDark(false);
    else if (saved === "dark") setDark(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
      window.localStorage.setItem("th-theme", "dark");
    } else {
      root.classList.remove("dark");
      window.localStorage.setItem("th-theme", "light");
    }
  }, [dark]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-muted-foreground sm:flex">
            <Link href="/doc" className="transition-colors hover:text-foreground">
              Docs
            </Link>
            <Link href="/examples" className="transition-colors hover:text-foreground">
              Examples
            </Link>
            <Link href="/#why-th" className="transition-colors hover:text-foreground">
              Why .th
            </Link>
            <Link href="/#ide" className="transition-colors hover:text-foreground">
              IDE
            </Link>
            <Link href="/playground" className="transition-colors hover:text-foreground">
              Playground
            </Link>
            <Link href="/llm" className="transition-colors hover:text-foreground">
              /llm
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <CommandSearch />
          <a
            href="https://www.cedzlabs.com/open-source"
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-card-foreground transition-colors hover:bg-accent lg:inline-flex"
          >
            <Heart className="h-3.5 w-3.5" />
            Sponsor
          </a>
          <ShareWithAgent />
          <Link
            href="/playground"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
          >
            <Terminal className="h-3.5 w-3.5" />
            Try .th
          </Link>
          <a
            href="https://github.com/yakkshit/TypeHuman"
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:inline-flex"
          >
            GitHub
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            aria-label="Toggle theme"
            onClick={() => setDark((d) => !d)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-card-foreground transition-colors hover:bg-accent"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
