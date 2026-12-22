"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, FileText, Terminal, ArrowRight, X } from "lucide-react";

interface SearchItem {
  title: string;
  category: string;
  href: string;
  keywords: string;
}

const SEARCH_ITEMS: SearchItem[] = [
  { title: "Installation (npm, bun, pip, macOS .dmg, Windows)", category: "Get Started", href: "/doc#install", keywords: "install npm bun pip dmg windows wsl exe" },
  { title: "How Variables Work (x = 10, const/let inference)", category: "Language Core", href: "/doc#variables", keywords: "var let const variable memory scope architecture" },
  { title: "Functions & Types (fn, int, float, decimal, str, bool)", category: "Language Core", href: "/doc#functions", keywords: "fn return types int float decimal" },
  { title: "Exact Math (decimal) vs Science Math (float)", category: "Language Core", href: "/doc#math", keywords: "decimal float 0.1 0.2 dec div" },
  { title: "Strict Equality (==) & none", category: "Language Core", href: "/doc#equality", keywords: "equality == === null undefined none" },
  { title: "Math & Vector Symbols Palette (π, ∑, ∫, ∂, √, dot)", category: "Math", href: "/symbols", keywords: "pi sigma integral deriv sqrt dot symbols copy" },
  { title: "Lists, Queues, REST APIs & MCP Tools", category: "Stdlib & Frameworks", href: "/doc#frameworks", keywords: "list queue rest api mcp tool server" },
  { title: "Polyglot Plugins (py, rust, go, php) & Inbound SDKs", category: "Polyglot", href: "/doc#polyglot", keywords: "python rust go php java nextjs django" },
  { title: "OS Sandbox (allow { fs, net, exec }) & permissions.json", category: "Security", href: "/doc#security", keywords: "allow sandbox fs net exec permissions glob" },
  { title: "Cryptographic Human Signatures (th keygen, sign, verify)", category: "Security", href: "/doc#provenance", keywords: "sign verify keygen ed25519 human ai" },
  { title: "Anti-Scraping Honeypot (trap.canary & trap.challenge)", category: "Security", href: "/doc#honeypot", keywords: "trap canary challenge honeypot pow" },
  { title: "Interactive .th Playground", category: "Tools", href: "/playground", keywords: "playground run browser test" },
  { title: "LLM & Agent Specification (/llm)", category: "AI Agents", href: "/llm", keywords: "llm llms.txt agent prompt spec" }
];

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_ITEMS;
    return SEARCH_ITEMS.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  function navigate(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Search docs...</span>
        <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground md:inline">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-background/70 px-4 pt-20 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filtered[0]) {
                    navigate(filtered[0].href);
                  }
                }}
                placeholder="Search syntax, variables, install, MCP, security..."
                className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="shadcn-scroll max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                  No matching documentation found.
                </div>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.href.startsWith("/doc") ? (
                        <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <Terminal className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-card-foreground">
                          {item.title}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground">
                          {item.category}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
