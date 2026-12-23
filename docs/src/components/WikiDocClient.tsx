"use client";

import { useEffect, useState } from "react";
import { RefreshCw, FileCode2 } from "lucide-react";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

export function WikiDocClient({
  rawUrl,
  initialMarkdown,
  initialSource
}: {
  rawUrl: string;
  initialMarkdown: string;
  initialSource: "wiki" | "fallback";
}) {
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [source, setSource] = useState<"wiki" | "fallback">(initialSource);
  const [syncing, setSyncing] = useState(false);

  async function syncFromWiki() {
    setSyncing(true);
    try {
      const res = await fetch(rawUrl, { cache: "no-store" });
      if (res.ok) {
        const text = (await res.text()).trim();
        if (text.length > 0 && !text.startsWith("<!DOCTYPE")) {
          setMarkdown(text);
          setSource("wiki");
        }
      }
    } catch {
      // Keep existing content if offline or wiki page not created yet
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    if (initialSource === "fallback") {
      syncFromWiki();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawUrl, initialSource]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          <FileCode2 className="h-3 w-3" />
          {source === "wiki" ? "Live GitHub Wiki" : "Wiki-backed (fallback)"}
        </span>
        <button
          type="button"
          onClick={syncFromWiki}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing..." : "Sync Wiki"}
        </button>
      </div>

      <article className="min-w-0">
        <MarkdownRenderer markdown={markdown} />
      </article>
    </div>
  );
}
