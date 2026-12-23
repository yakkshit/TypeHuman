import { ALL_DOC_SECTIONS, DOC_GROUPS, type DocNavItem } from "@/data/docsRegistry";

export const WIKI_BASE_RAW = "https://raw.githubusercontent.com/wiki/yakkshit/TypeHuman";
export const WIKI_WEB_BASE = "https://github.com/yakkshit/TypeHuman/wiki";

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface WikiDocResult {
  item: DocNavItem;
  group: string;
  markdown: string;
  source: "wiki" | "fallback";
  headings: TocHeading[];
  editUrl: string;
  rawUrl: string;
  prev: DocNavItem | null;
  next: DocNavItem | null;
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~()[\]{}]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function extractHeadings(markdown: string): TocHeading[] {
  const headings: TocHeading[] = [];
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (match) {
      const level = match[1].length as 2 | 3;
      const text = match[2].trim();
      headings.push({
        id: slugifyHeading(text),
        text,
        level
      });
    }
  }
  return headings;
}

const FALLBACK_SNIPPETS: Record<string, string> = {
  "Installation": `## Quick Install

\`\`\`bash
# Run immediately without global install
npx typehuman examples/hello.th

# Or install globally (macOS, Linux, Windows)
npm install -g typehuman
th doctor
\`\`\`

## Other Package Managers

- **Bun:** \`bun add -g typehuman\`
- **Python:** \`pip install typehuman\`
- **macOS / Linux Binaries:** Download from [GitHub Releases](https://github.com/yakkshit/TypeHuman/releases/latest)`,
  "First-Program": `## Initialize a Project

\`\`\`bash
th init my-app
cd my-app
th main.th
\`\`\`

## Hello TypeHuman

\`\`\`th
allow { fs: false, net: false }

name = "TypeHuman"
print("Hello,", name)
\`\`\``,
  "Updates-and-CLI": `## Core CLI Commands

These commands match \`/llms.txt\` 1:1:

| Command | Purpose |
| --- | --- |
| \`th <file.th>\` | Run a \`.th\` file |
| \`th check <file.th>\` | Validate syntax, capabilities, and AST hash |
| \`th debug <file.th>\` | Run with Time & Space (heap delta) trace |
| \`th graph <file.th>\` | Emit deterministic Knowledge Graph JSON |
| \`th adapters\` | List installed language plugins |
| \`th edit <file.th>\` | Open in terminal editor with \`th check\` on save |
| \`th fmt [--check] <file.th>\` | Format \`.th\` source consistently |
| \`th doctor\` | Verify local runtimes (\`bun\`, \`python3\`, \`rustc\`, \`go\`, \`cc\`, \`zig\`, etc.) |
| \`th update\` | Update CLI/runtime to the latest release |
| \`th security-fix\` | Apply security & bug-fix patches only |
| \`th keygen\` / \`th sign\` / \`th verify\` | Ed25519 human provenance |`,
  "OS-Sandbox-Allow": `## Capability Manifest

Every \`.th\` file starts locked down. Sensitive operations require an explicit \`allow\` manifest at the top of the file:

\`\`\`th
allow {
  fs: "./data",
  net: false,
  exec: false
}
\`\`\`

## Why This Matters for AI Agents

If an AI-generated script tries to call \`rest.get()\` or \`py.run()\` without permission, the compiler and runtime reject it before execution.`
};

function buildFallbackMarkdown(item: DocNavItem): string {
  const custom = FALLBACK_SNIPPETS[item.slug];
  if (custom) {
    return `${item.summary}\n\n${custom}\n\n> [!NOTE]\n> This page is synced from the **TypeHuman GitHub Wiki** so the main repository stays lightweight. [Contribute or expand this page on the Wiki](${WIKI_WEB_BASE}/${item.slug}).`;
  }
  return `## Overview\n\n${item.summary}\n\n## Wiki-Backed Documentation\n\nTypeHuman keeps full long-form guides in the **GitHub Wiki** (\`${item.slug}.md\`) so the main repository stays fast and compact.\n\n- **Wiki Page:** [${WIKI_WEB_BASE}/${item.slug}](${WIKI_WEB_BASE}/${item.slug})\n- **Agent Spec:** See [/llms.txt](/llms.txt) for the complete single-file syntax reference.\n- **Try It Live:** Open the [Interactive Playground](/playground) or [Examples Cookbook](/examples).`;
}

export async function loadWikiDoc(slug: string): Promise<WikiDocResult | null> {
  const idx = ALL_DOC_SECTIONS.findIndex((s) => s.slug === slug);
  if (idx === -1) return null;

  const item = ALL_DOC_SECTIONS[idx];
  const groupObj = DOC_GROUPS.find((g) => g.items.some((i) => i.slug === slug));
  const group = groupObj?.group ?? "Documentation";
  const prev = idx > 0 ? ALL_DOC_SECTIONS[idx - 1] : null;
  const next = idx < ALL_DOC_SECTIONS.length - 1 ? ALL_DOC_SECTIONS[idx + 1] : null;
  const rawUrl = `${WIKI_BASE_RAW}/${item.slug}.md`;
  const editUrl = `${WIKI_WEB_BASE}/${item.slug}/_edit`;

  let markdown = "";
  let source: "wiki" | "fallback" = "fallback";

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(rawUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const text = (await res.text()).trim();
      if (text.length > 0 && !text.startsWith("<!DOCTYPE")) {
        markdown = text;
        source = "wiki";
      }
    }
  } catch {
    // Wiki page not yet created or offline during build — use compact fallback
  }

  if (!markdown) {
    markdown = buildFallbackMarkdown(item);
  }

  return {
    item,
    group,
    markdown,
    source,
    headings: extractHeadings(markdown),
    editUrl,
    rawUrl,
    prev,
    next
  };
}
