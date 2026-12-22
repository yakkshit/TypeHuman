"use client";

import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

const INSTALL_OPTIONS = [
  {
    id: "npm",
    label: "npm / npx",
    code: `# Run immediately without installing:
npx typehuman examples/hello.th

# Or install globally (macOS, Linux, Windows):
npm install -g typehuman
th doctor`
  },
  {
    id: "bun",
    label: "bun",
    code: `# Run with Bun (fast):
bunx typehuman examples/hello.th

# Or install globally:
bun add -g typehuman`
  },
  {
    id: "pip",
    label: "pip (Python)",
    code: `# Install Python integration:
pip install typehuman

# Use inside Python / Django / FastAPI:
# import typehuman
# print(typehuman.run("examples/hello.th"))`
  },
  {
    id: "windows",
    label: "Windows",
    code: `# Native .exe installer is coming in a few days.
# Use TypeHuman today on Windows PowerShell or WSL2:
npm install -g typehuman
npx typehuman examples/hello.th

# Or in Python:
pip install typehuman`
  },
  {
    id: "dmg",
    label: "macOS .dmg",
    code: `# Note: .dmg is macOS-only and currently an unsigned CLI archive.
# If macOS Gatekeeper blocks it, run:
xattr -d com.apple.quarantine /usr/local/bin/th

# Recommended (zero Gatekeeper warnings):
npm install -g typehuman`
  }
];

export function InstallTabs() {
  const [active, setActive] = useState("npm");
  const [copied, setCopied] = useState(false);
  const current = INSTALL_OPTIONS.find((o) => o.id === active) ?? INSTALL_OPTIONS[0];

  function copy() {
    navigator.clipboard?.writeText(current.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {INSTALL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setActive(opt.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-mono transition-colors ${
                active === opt.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-[11px] font-mono text-muted-foreground hover:text-foreground"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="flex items-center gap-2 border-b border-border bg-background/40 px-4 py-1.5 font-mono text-[11px] text-muted-foreground">
        <Terminal className="h-3 w-3" />
        Terminal
      </div>
      <pre className="shadcn-scroll overflow-x-auto bg-background p-4 font-mono text-xs sm:text-[13px] text-foreground">
        <code>{current.code}</code>
      </pre>
    </div>
  );
}
