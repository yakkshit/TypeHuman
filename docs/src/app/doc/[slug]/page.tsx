import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronRight, ExternalLink } from "lucide-react";
import { ALL_DOC_SECTIONS } from "@/data/docsRegistry";
import { loadWikiDoc } from "@/lib/wikiDocs";
import { DocSidebar } from "@/components/DocSidebar";
import { WikiDocClient } from "@/components/WikiDocClient";
import { InstallTabs } from "@/components/InstallTabs";
import { ScrollArea } from "@/components/ScrollArea";

export function generateStaticParams() {
  return ALL_DOC_SECTIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = ALL_DOC_SECTIONS.find((s) => s.slug === slug);
  if (!item) return { title: "Docs" };
  return {
    title: item.label,
    description: item.summary
  };
}

export default async function DocSlugPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = await loadWikiDoc(slug);
  if (!doc) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-12">
        <DocSidebar activeSlug={doc.item.slug} breadcrumb={doc.item.label} />

        <main className="min-w-0 lg:col-span-6">
          <div className="mb-6 border-b border-border pb-6">
            <nav
              aria-label="Breadcrumb"
              className="mb-3 hidden items-center gap-1.5 text-xs font-mono text-muted-foreground lg:flex"
            >
              <Link href="/doc" className="hover:text-foreground">
                Docs
              </Link>
              <ChevronRight className="h-3 w-3" />
              <span>{doc.group}</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-foreground">{doc.item.label}</span>
            </nav>

            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {doc.item.label}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{doc.item.summary}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <Link
                href="/doc/Time-and-Space-Complexity"
                className="rounded-full border border-border bg-card px-2.5 py-0.5 hover:border-primary/50 hover:text-foreground"
              >
                ⏱️ Time &amp; Space: run <code>th debug</code> / <code>th graph</code>
              </Link>
              <Link
                href="/doc/Glossary"
                className="rounded-full border border-border bg-card px-2.5 py-0.5 hover:border-primary/50 hover:text-foreground"
              >
                📖 Glossary
              </Link>
            </div>
          </div>

          {doc.item.slug === "Installation" && (
            <div className="mb-8">
              <InstallTabs />
            </div>
          )}

          <WikiDocClient
            rawUrl={doc.rawUrl}
            initialMarkdown={doc.markdown}
            initialSource={doc.source}
          />

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-xs">
            <a
              href={doc.editUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
            >
              Edit this page on GitHub Wiki
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/play"
                className="font-mono text-primary hover:underline"
              >
                ⚔️ Test this rule in TH Dungeon →
              </Link>
              <Link
                href="/ide"
                className="font-mono text-muted-foreground hover:text-foreground"
              >
                Open in IDE →
              </Link>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {doc.prev ? (
              <Link
                href={`/doc/${doc.prev.slug}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-muted-foreground">Previous</div>
                  <div className="truncate text-sm font-medium text-card-foreground">
                    {doc.prev.label}
                  </div>
                </div>
              </Link>
            ) : (
              <div />
            )}

            {doc.next && (
              <Link
                href={`/doc/${doc.next.slug}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-right transition-colors hover:bg-accent"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-mono text-muted-foreground">Next</div>
                  <div className="truncate text-sm font-medium text-card-foreground">
                    {doc.next.label}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            )}
          </div>
        </main>

        {/* Right Page-Specific TOC */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-20 rounded-xl border border-border bg-card p-4">
            <div className="mb-3 text-xs font-semibold text-foreground">On this page</div>
            <ScrollArea maxHeight="max-h-[70vh]">
              {doc.headings.length === 0 ? (
                <p className="text-xs text-muted-foreground">No subsections on this page.</p>
              ) : (
                <ul className="space-y-1.5 pr-2 text-xs">
                  {doc.headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
                      <a
                        href={`#${h.id}`}
                        className="block py-0.5 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </div>
        </aside>
      </div>
    </div>
  );
}
