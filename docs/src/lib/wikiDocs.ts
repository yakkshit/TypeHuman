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
  "FAQ": `## Why not just use strict TypeScript + ESLint?

TypeScript and ESLint are great for catching type mistakes. TypeHuman (\`.th\`) focuses on three things \`tsc\` and linters do not enforce:

1. **OS Sandbox by Default (\`allow {}\`):** Every \`.th\` file blocks file reads, network calls, and shell commands unless you explicitly allow them.
2. **Human Signatures (\`th sign\`):** Proves a human actually reviewed a file (\`HUMAN_VERIFIED\`) instead of leaving unreviewed AI code in production.
3. **Call Python, Rust, Zig, or C Directly:** Run native code and exact base-10 math (\`dec("0.1").add("0.2") == "0.3"\`) from one readable file without FFI glue.

## Can I use \`.th\` inside Next.js or React?

Yes. Write \`.thx\` components (\`th build Card.thx --out-dir=src/generated\`) or compile API routes with \`th build api.th --target=nextjs-api\`.`,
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
| \`th add <dir>\` / \`th pkgs\` / \`th remove <pkg>\` | Install, list, or remove \`.th\` packages in \`.typehuman/pkgs/\` (zero \`postinstall\`) |
| \`th pkg init <name>\` / \`th pkg check [dir]\` | Scaffold and validate a \`.th\` package (\`th.json\`, \`index.th\`, \`test.th\`) |
| \`th skill init\` | Install compact \`< 4 KB\` \`O(1)\`-context AI \`SKILL.md\` into \`.agents/skills/typehuman/\` |
| \`th releases [version]\` | Show per-version release notes, new features, & fixes |
| \`th update\` | Update CLI/runtime to the latest release |
| \`th security-fix\` | Apply security & bug-fix patches only |
| \`th keygen\` / \`th sign\` / \`th verify\` | Ed25519 human provenance |`,
  "Packages-and-AI-Skills": `## 1. Creating a \`.th\` Package

Scaffold a clean, sandboxed package in one command:

\`\`\`bash
th pkg init my-math-pkg
cd my-math-pkg
\`\`\`

This creates three files:
- \`th.json\` — package manifest (\`name\`, \`version\`, \`main: "index.th"\`, \`license: "MIT"\`)
- \`index.th\` — starts with \`allow { fs: false, net: false, exec: false }\` and typed \`fn\` exports
- \`test.th\` — built-in \`test "..." { assert(...) }\` suite

Validate your package before sharing or publishing:

\`\`\`bash
th test test.th     # run package tests
th pkg check .      # validate th.json, TH001-TH023 rules, allow {}, and AST hash
th sign index.th    # attach Ed25519 human provenance signature
\`\`\`

## 2. Installing & Importing Packages

TypeHuman installs packages into \`.typehuman/pkgs/\` with **zero \`postinstall\` scripts** and records AST hashes + capabilities in \`.typehuman/th.lock.json\`:

\`\`\`bash
th add ./my-math-pkg
th pkgs
\`\`\`

\`\`\`th
use math from "my-math-pkg"
print(math.addExact("0.1", "0.2")) // "0.3"
\`\`\`

> [!IMPORTANT]
> **Duplicate & Clone Protection:** \`th add\` blocks identical package ASTs (\`DuplicatePackageError\`) and duplicate function bodies (\`DuplicateFunctionError\`). Reuse existing packages via \`use\` instead of copying utilities.

## 3. \`O(1)\` AI Agent Skill (\`th skill init\`)

Instead of pasting huge docs into prompts, install TypeHuman's compact \`< 4 KB\` skill file once per project:

\`\`\`bash
th skill init
\`\`\`

This writes \`.agents/skills/typehuman/SKILL.md\` (also hosted at [https://typehuman.cedzlabs.com/skill.md](/skill.md)), giving AI coding agents exact syntax, sandbox, complexity, and package-authoring rules with \`O(1)\` context overhead.`,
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
