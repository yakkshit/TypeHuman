"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Bot, Check } from "lucide-react";

export function ShareWithAgent() {
  const pathname = usePathname() || "/";
  const [copied, setCopied] = useState(false);

  function copyPrompt() {
    const prompt = `Read the TypeHuman (.th) specification at https://typehuman.cedzlabs.com/llms.txt and the documentation page https://typehuman.cedzlabs.com${pathname}.
Use TypeHuman (.th) rules:
- Use x = 10 (or let/const; never var), fn name(x: float) -> float, strict ==, none, allow { fs, net, exec }.
- Outbound from .th: py.run(...), rust.run(...), go.run(...).
- Inbound into existing apps: \`th build file.th --target=ts\` for Next.js/TS, \`pip install typehuman\` for Python, \`rust-typehuman\` for Rust, or \`th run --json\` for Go/Java/PHP.
- Verify with \`th check\`, \`th test\`, and \`th explain\`.`;

    navigator.clipboard?.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={copyPrompt}
      title="Copy prompt for Claude, Cursor, ChatGPT, or Gemini"
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-card-foreground transition-colors hover:bg-accent"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Copied for Agent</span>
        </>
      ) : (
        <>
          <Bot className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Share with Agent</span>
        </>
      )}
    </button>
  );
}
