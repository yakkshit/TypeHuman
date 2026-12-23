"use client";

import React, { useState } from "react";
import { Check, Copy, WrapText } from "lucide-react";
import { slugifyHeading } from "@/lib/wikiDocs";

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);

  function copy() {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-1.5 text-[11px] font-mono text-muted-foreground">
        <span>{lang || "text"}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWrap((w) => !w)}
            title="Toggle line wrap"
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors hover:bg-accent hover:text-foreground ${
              wrap ? "bg-accent text-foreground" : ""
            }`}
          >
            <WrapText className="h-3 w-3" />
            <span>{wrap ? "Wrapped" : "Wrap"}</span>
          </button>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 transition-colors hover:bg-accent hover:text-foreground"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>
      <pre
        className={`shadcn-scroll p-4 font-mono text-xs leading-relaxed text-card-foreground sm:text-[13px] ${
          wrap ? "whitespace-pre-wrap break-words" : "overflow-x-auto whitespace-pre"
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(`[^`]+`|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const external = linkMatch[2].startsWith("http");
        parts.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target={external ? "_blank" : undefined}
            rel={external ? "noreferrer" : undefined}
            className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            {linkMatch[1]}
          </a>
        );
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownRenderer({ markdown }: { markdown: string }) {
  const lines = markdown.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      elements.push(<CodeBlock key={key++} lang={lang} code={codeLines.join("\n")} />);
      continue;
    }

    // Headings
    const hMatch = /^(#{1,3})\s+(.+)$/.exec(line.trim());
    if (hMatch) {
      const level = hMatch[1].length;
      const text = hMatch[2].trim();
      const id = slugifyHeading(text);
      if (level === 1) {
        elements.push(
          <h1 key={key++} id={id} className="scroll-mt-20 text-3xl font-semibold tracking-tight text-foreground">
            {renderInline(text)}
          </h1>
        );
      } else if (level === 2) {
        elements.push(
          <h2 key={key++} id={id} className="mt-8 scroll-mt-20 border-b border-border pb-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {renderInline(text)}
          </h2>
        );
      } else {
        elements.push(
          <h3 key={key++} id={id} className="mt-6 scroll-mt-20 text-base font-semibold text-foreground sm:text-lg">
            {renderInline(text)}
          </h3>
        );
      }
      i++;
      continue;
    }

    // Blockquote / GitHub Callout
    if (line.trim().startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const first = quoteLines[0] ?? "";
      const alertMatch = /^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]$/.exec(first);
      const label = alertMatch ? alertMatch[1] : null;
      const body = alertMatch ? quoteLines.slice(1).join(" ") : quoteLines.join(" ");
      elements.push(
        <blockquote
          key={key++}
          className="my-4 rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground sm:text-sm"
        >
          {label && (
            <div className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
              {label}
            </div>
          )}
          <p>{renderInline(body)}</p>
        </blockquote>
      );
      continue;
    }

    // Markdown Table
    if (line.trim().startsWith("|") && i + 1 < lines.length && lines[i + 1].includes("---")) {
      const headerCells = line
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(
          lines[i]
            .split("|")
            .map((c) => c.trim())
            .filter(Boolean)
        );
        i++;
      }
      elements.push(
        <div key={key++} className="my-4 overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                {headerCells.map((cell, idx) => (
                  <th key={idx} className="px-4 py-2.5 font-medium">
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 text-muted-foreground">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered List
    if (/^[-*]\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      elements.push(
        <ul key={key++} className="my-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith("|")
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    elements.push(
      <p key={key++} className="my-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
        {renderInline(paraLines.join(" "))}
      </p>
    );
  }

  return <div className="space-y-1">{elements}</div>;
}
