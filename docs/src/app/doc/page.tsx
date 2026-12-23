import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, ExternalLink, Terminal } from "lucide-react";
import { DocSidebar } from "@/components/DocSidebar";
import { InstallTabs } from "@/components/InstallTabs";
import { DOC_GROUPS, PERSONA_TRACKS } from "@/data/docsRegistry";
import { WIKI_WEB_BASE } from "@/lib/wikiDocs";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Step-by-step TypeHuman (.th) documentation backed by the GitHub Wiki, with persona start tracks and CLI reference synced to /llms.txt."
};

const CLI_REFERENCE = [
  { cmd: "th <file.th>", desc: "Run a .th file inside its allow { ... } sandbox" },
  { cmd: "th check <file.th>", desc: "Validate syntax, capabilities, and AST hash" },
  { cmd: "th debug <file.th>", desc: "Run with Time & Space (heap delta) trace" },
  { cmd: "th graph <file.th>", desc: "Emit deterministic Knowledge Graph JSON" },
  { cmd: "th adapters", desc: "List installed polyglot language plugins" },
  { cmd: "th edit <file.th>", desc: "Open terminal editor with auto-check on save" },
  { cmd: "th fmt [--check] <file.th>", desc: "Format .th source consistently (no semicolons)" },
  { cmd: "th doctor", desc: "Verify local runtimes (bun, python3, rustc, go, cc, zig, etc.)" },
  { cmd: "th update", desc: "Update CLI/runtime to the latest feature release" },
  { cmd: "th security-fix", desc: "Apply security & bug-fix patches only" },
  { cmd: "th keygen / sign / verify", desc: "Ed25519 human provenance signatures" }
];

export default function DocHubPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-12">
        <DocSidebar breadcrumb="Overview" />

        <main className="min-w-0 space-y-10 lg:col-span-9">
          <div className="border-b border-border pb-6">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5" />
              Wiki-Backed Docs · Synced with /llms.txt
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              TypeHuman (.th) Documentation
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Documentation pages are fetched from the{" "}
              <a
                href={WIKI_WEB_BASE}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground underline underline-offset-4"
              >
                TypeHuman GitHub Wiki
              </a>{" "}
              so the core repository stays lightweight. Pick a start track below or
              browse any topic.
            </p>
          </div>

          {/* Persona Start Tracks */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Start Here (Choose Your Track)
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {PERSONA_TRACKS.map((track) => (
                <Link
                  key={track.id}
                  href={track.href}
                  className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:bg-accent"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
                      <span>Track</span>
                      <span>{track.time}</span>
                    </div>
                    <h3 className="text-base font-semibold text-card-foreground">
                      {track.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {track.desc}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-foreground">
                    Start track
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Quick Install */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Quick Install
            </h2>
            <InstallTabs />
          </section>

          {/* Single Source of Truth CLI Reference */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                CLI Reference (Synced with /llms.txt)
              </h2>
              <Link
                href="/llms.txt"
                className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
              >
                <Terminal className="h-3.5 w-3.5" />
                View /llms.txt
              </Link>
            </div>
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Command</th>
                    <th className="px-4 py-2.5 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {CLI_REFERENCE.map((row) => (
                    <tr key={row.cmd}>
                      <td className="px-4 py-2.5 font-mono text-xs text-foreground">
                        {row.cmd}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* All Wiki Pages Directory */}
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                All Documentation Pages
              </h2>
              <a
                href={WIKI_WEB_BASE}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Open GitHub Wiki
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {DOC_GROUPS.map((grp) => (
                <div
                  key={grp.group}
                  className="rounded-xl border border-border bg-card p-5 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-card-foreground">
                    {grp.group}
                  </h3>
                  <ul className="space-y-2">
                    {grp.items.map((item) => (
                      <li key={item.slug}>
                        <Link
                          href={`/doc/${item.slug}`}
                          className="group block rounded-lg border border-transparent p-2 transition-colors hover:border-border hover:bg-accent"
                        >
                          <div className="flex items-center justify-between text-xs font-medium text-foreground">
                            <span>{item.label}</span>
                            <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5" />
                          </div>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {item.summary}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
