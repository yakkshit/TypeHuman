"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Moon, Sun, Terminal, ArrowUpRight, Heart, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { CommandSearch } from "@/components/CommandSearch";
import { ShareWithAgent } from "@/components/ShareWithAgent";

export function Navbar() {
  const [dark, setDark] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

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
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-5">
          <Link href="/" className="flex shrink-0 items-center whitespace-nowrap">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-4 text-sm text-muted-foreground lg:flex">
            <Link href="/doc" className="whitespace-nowrap transition-colors hover:text-foreground">
              Docs
            </Link>
            <Link href="/examples" className="whitespace-nowrap transition-colors hover:text-foreground">
              Examples
            </Link>
            <Link href="/#why-th" className="whitespace-nowrap transition-colors hover:text-foreground">
              Why .th
            </Link>
            <Link href="/#ide" className="whitespace-nowrap transition-colors hover:text-foreground">
              IDE
            </Link>
            <Link href="/playground" className="whitespace-nowrap transition-colors hover:text-foreground">
              Playground
            </Link>
            <Link href="/play" className="whitespace-nowrap transition-colors hover:text-foreground">
              Arcade
            </Link>
            <Link href="/community" className="whitespace-nowrap transition-colors hover:text-foreground">
              Community
            </Link>
            <Link href="/llm" className="whitespace-nowrap transition-colors hover:text-foreground">
              /llm
            </Link>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <CommandSearch />
          <a
            href="https://www.cedzlabs.com/open-source"
            target="_blank"
            rel="noreferrer"
            className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-card-foreground transition-colors hover:bg-accent xl:inline-flex"
          >
            <Heart className="h-3.5 w-3.5" />
            Sponsor
          </a>
          <div className="hidden shrink-0 sm:block">
            <ShareWithAgent />
          </div>
          <Link
            href="/playground"
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent sm:inline-flex"
          >
            <Terminal className="h-3.5 w-3.5" />
            Try .th
          </Link>
          <a
            href="https://github.com/yakkshit/TypeHuman"
            target="_blank"
            rel="noreferrer"
            className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 md:inline-flex"
          >
            GitHub
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            aria-label="Toggle theme"
            onClick={() => setDark((d) => !d)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-card-foreground transition-colors hover:bg-accent"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-card-foreground transition-colors hover:bg-accent lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-background px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
            <Link href="/doc" onClick={() => setMobileOpen(false)} className="py-1 hover:text-foreground">
              Docs
            </Link>
            <Link href="/examples" onClick={() => setMobileOpen(false)} className="py-1 hover:text-foreground">
              Examples
            </Link>
            <Link href="/#why-th" onClick={() => setMobileOpen(false)} className="py-1 hover:text-foreground">
              Why .th
            </Link>
            <Link href="/#ide" onClick={() => setMobileOpen(false)} className="py-1 hover:text-foreground">
              IDE
            </Link>
            <Link href="/playground" onClick={() => setMobileOpen(false)} className="py-1 hover:text-foreground">
              Playground
            </Link>
            <Link href="/play" onClick={() => setMobileOpen(false)} className="py-1 hover:text-foreground">
              Arcade
            </Link>
            <Link href="/community" onClick={() => setMobileOpen(false)} className="py-1 hover:text-foreground">
              Community
            </Link>
            <Link href="/llm" onClick={() => setMobileOpen(false)} className="py-1 hover:text-foreground">
              /llm
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-2">
              <ShareWithAgent />
              <a
                href="https://www.cedzlabs.com/open-source"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-card-foreground"
              >
                <Heart className="h-3.5 w-3.5" />
                Sponsor
              </a>
              <a
                href="https://github.com/yakkshit/TypeHuman"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
              >
                GitHub
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
