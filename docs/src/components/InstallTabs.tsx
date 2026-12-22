"use client";

import { useState } from "react";
import { Check, Copy, Download, Terminal } from "lucide-react";

interface InstallOption {
  id: string;
  label: string;
  code: string;
  downloadUrl?: string;
  downloadLabel?: string;
  shaUrl?: string;
}

const INSTALL_OPTIONS: InstallOption[] = [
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
npx typehuman examples/hello.th`
  },
  {
    id: "dmg",
    label: "macOS .dmg",
    downloadUrl:
      "https://github.com/yakkshit/TypeHuman/releases/latest/download/TypeHuman-macos-arm64.dmg",
    downloadLabel: "Download TypeHuman-macos-arm64.dmg (Unsigned)",
    shaUrl:
      "https://github.com/yakkshit/TypeHuman/releases/latest/download/TypeHuman-macos-arm64.dmg.sha256",
    code: `# After downloading TypeHuman-macos-arm64.dmg:
# Open the .dmg, copy 'th' to /usr/local/bin/th, then run:
xattr -d com.apple.quarantine /usr/local/bin/th
th --help

# Or skip Gatekeeper completely with npm:
npm install -g typehuman`
  },
  {
    id: "linux",
    label: "Linux Binary",
    downloadUrl:
      "https://github.com/yakkshit/TypeHuman/releases/latest/download/th-linux-x64",
    downloadLabel: "Download th-linux-x64",
    shaUrl:
      "https://github.com/yakkshit/TypeHuman/releases/latest/download/th-linux-x64.sha256",
    code: `# Verify checksum and make executable:
sha256sum -c th-linux-x64.sha256
chmod +x th-linux-x64 && sudo mv th-linux-x64 /usr/local/bin/th`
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

      {current.downloadUrl && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/30 px-4 py-2.5">
          <a
            href={current.downloadUrl}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            {current.downloadLabel}
          </a>
          {current.shaUrl && (
            <a
              href={current.shaUrl}
              className="rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground"
            >
              Verify .sha256
            </a>
          )}
        </div>
      )}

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
