"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Sparkles, X, Download } from "lucide-react";

const CURRENT_DOCS_VERSION = "v0.6.11";

export function AnnouncementBar() {
  const [visible, setVisible] = useState(true);
  const [latestTag, setLatestTag] = useState<string | null>(null);
  const [dmgUrl, setDmgUrl] = useState<string>("https://github.com/yakkshit/TypeHuman/releases/latest");

  useEffect(() => {
    try {
      const cached = window.sessionStorage.getItem("th_latest_release");
      if (cached) {
        const parsed = JSON.parse(cached) as { tag: string; url: string };
        setLatestTag(parsed.tag);
        setDmgUrl(parsed.url);
        return;
      }
    } catch {
      // ignore storage errors
    }

    fetch("https://api.github.com/repos/yakkshit/TypeHuman/releases/latest")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { tag_name?: string; html_url?: string; assets?: Array<{ name: string; browser_download_url: string }> } | null) => {
        if (!data?.tag_name) return;
        const dmgAsset = data.assets?.find((a) => a.name.endsWith(".dmg"));
        const url = dmgAsset?.browser_download_url ?? data.html_url ?? "https://github.com/yakkshit/TypeHuman/releases/latest";
        setLatestTag(data.tag_name);
        setDmgUrl(url);
        try {
          window.sessionStorage.setItem("th_latest_release", JSON.stringify({ tag: data.tag_name, url }));
        } catch {
          // ignore
        }
      })
      .catch(() => {});
  }, []);

  if (!visible) return null;

  const hasNewer = latestTag && latestTag !== CURRENT_DOCS_VERSION;

  return (
    <div className="border-b border-border bg-card/90 text-card-foreground">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <p className="truncate text-muted-foreground sm:text-[13px]">
            {hasNewer ? (
              <>
                New release <span className="font-mono font-semibold text-foreground">{latestTag}</span> is live — update CLI, VS Code ext, or .dmg!
              </>
            ) : (
              <>
                <span className="font-mono font-medium text-foreground">{latestTag ?? CURRENT_DOCS_VERSION}</span> is live · Built by{" "}
                <span className="font-medium text-foreground">yakkshit.com</span>
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <a
            href={dmgUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Download className="h-3 w-3" />
            {hasNewer ? `Update ${latestTag}` : "Download .dmg"}
          </a>
          <Link
            href="/play"
            className="hidden text-xs font-medium text-foreground transition-opacity hover:opacity-80 sm:inline"
          >
            Play Arcade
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
