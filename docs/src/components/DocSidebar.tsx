"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Menu, X } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";
import { DOC_GROUPS } from "@/data/docsRegistry";

export function DocSidebar({
  activeSlug,
  breadcrumb
}: {
  activeSlug?: string;
  breadcrumb: string;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <>
      <div className="mb-4 flex items-center justify-between border-b border-border pb-3 lg:hidden">
        <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
          <span>Docs</span>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground">{breadcrumb}</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-card-foreground"
        >
          {mobileNavOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
          Menu
        </button>
      </div>

      <aside className={`${mobileNavOpen ? "block" : "hidden"} lg:block lg:col-span-3`}>
        <div className="sticky top-20 rounded-xl border border-border bg-card p-4">
          <ScrollArea maxHeight="max-h-[75vh]">
            <nav aria-label="Documentation sidebar" className="space-y-5 pr-2">
              <div>
                <Link
                  href="/doc"
                  onClick={() => setMobileNavOpen(false)}
                  className={`block rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                    !activeSlug
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  Overview &amp; Start Tracks
                </Link>
              </div>
              {DOC_GROUPS.map((grp) => (
                <div key={grp.group}>
                  <div className="mb-2 px-2 text-xs font-semibold text-foreground">
                    {grp.group}
                  </div>
                  <ul className="space-y-0.5">
                    {grp.items.map((item) => {
                      const active = item.slug === activeSlug;
                      return (
                        <li key={item.slug}>
                          <Link
                            href={`/doc/${item.slug}`}
                            onClick={() => setMobileNavOpen(false)}
                            className={`block rounded-md px-2 py-1.5 text-xs transition-colors ${
                              active
                                ? "bg-accent font-medium text-foreground"
                                : "text-muted-foreground hover:bg-accent hover:text-foreground"
                            }`}
                          >
                            {item.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </ScrollArea>
        </div>
      </aside>
    </>
  );
}
