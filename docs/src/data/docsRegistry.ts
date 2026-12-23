export interface DocNavItem {
  id: string;
  slug: string;
  label: string;
  keywords: string;
  summary: string;
}

export interface DocNavGroup {
  group: string;
  items: DocNavItem[];
}

export const DOC_GROUPS: DocNavGroup[] = [
  {
    group: "Get Started",
    items: [
      {
        id: "install",
        slug: "Installation",
        label: "Installation",
        keywords: "install npm bun pip dmg vscode cursor antigravity windows",
        summary: "Install TypeHuman via npm, bun, pip, macOS .dmg, or Linux binary."
      },
      {
        id: "quickstart",
        slug: "First-Program",
        label: "First Program",
        keywords: "hello world th init run",
        summary: "Initialize a .th project with th init and run your first file."
      },
      {
        id: "updates",
        slug: "Updates-and-CLI",
        label: "Updates & CLI Reference",
        keywords: "update upgrade security-fix check debug graph adapters doctor version fmt edit play",
        summary: "Single-command CLI reference synced with llms.txt: th check, debug, graph, adapters, update, and security-fix."
      },
      {
        id: "play-fmt-edit",
        slug: "Arcade-Formatter-and-Editor",
        label: "Arcade, Formatter & Editor",
        keywords: "play snake tetris ladders race fmt format edit terminal",
        summary: "Built-in terminal editor (th edit), formatter (th fmt), and developer arcade (th play)."
      }
    ]
  },
  {
    group: "Language & Control Flow",
    items: [
      {
        id: "variables",
        slug: "Variables-and-Architecture",
        label: "Variables & Architecture",
        keywords: "var let const variable memory scope",
        summary: "Implicit const/let inference without var or semicolons."
      },
      {
        id: "functions",
        slug: "Functions-and-Types",
        label: "Functions & Types",
        keywords: "fn return types int float decimal str bool class",
        summary: "Typed functions, classes, and banned any."
      },
      {
        id: "control-flow",
        slug: "Control-Flow",
        label: "Loops, If/Else & Switch",
        keywords: "for while loop if else switch case break repeat unless when",
        summary: "Clean control flow: for..of, while, repeat, unless, when, and ranges (1..10)."
      },
      {
        id: "equality",
        slug: "Strict-Equality-and-None",
        label: "Strict == & none",
        keywords: "equality == === null undefined none",
        summary: "Always-strict == equality and unified none empty value."
      }
    ]
  },
  {
    group: "Math, Matrices & Data",
    items: [
      {
        id: "math",
        slug: "Exact-Decimal-vs-Float",
        label: "Exact Decimal vs Float",
        keywords: "decimal float 0.1 0.2 dec div",
        summary: "Base-10 decimal math with dec() so 0.1 + 0.2 == 0.3."
      },
      {
        id: "matrices",
        slug: "Matrices-and-Vectors",
        label: "Matrices & Vectors (a * b)",
        keywords: "matrix matmul multiply transpose det vector dot scalar",
        summary: "Natural matrix multiplication, transpose, determinant, and vector dot products."
      },
      {
        id: "symbols",
        slug: "Math-and-Vector-Symbols",
        label: "Math & Vector Symbols",
        keywords: "pi sigma integral deriv sqrt dot symbols",
        summary: "Unicode math operators (π, ∑, ∫, ∂, √, ≤, ≥, ≠) with ASCII equivalents."
      },
      {
        id: "json-input",
        slug: "JSON-and-Terminal-Input",
        label: "JSON & Terminal input()",
        keywords: "json parse stringify pretty input stdin prompt",
        summary: "Safe JSON parsing/formatting and interactive stdin prompts."
      }
    ]
  },
  {
    group: "Frameworks & Polyglot",
    items: [
      {
        id: "nextjs",
        slug: "Nextjs-and-React",
        label: "Next.js & React (.tsx)",
        keywords: "nextjs react tsx component build target",
        summary: "Compile .th modules directly into Next.js Client Components (.th.tsx) or TypeScript (.th.ts)."
      },
      {
        id: "frameworks",
        slug: "Lists-Queues-REST-and-MCP",
        label: "Lists, Queues, REST & MCP",
        keywords: "list queue rest api mcp tool server tree graph btree",
        summary: "Built-in Queue, List, Tree, Graph, BTree, REST routes, and MCP tool servers."
      },
      {
        id: "polyglot",
        slug: "Polyglot-and-Use",
        label: "Polyglot & Namespaced use",
        keywords: "python rust go php java c cpp r dotnet zig django use from",
        summary: "Orchestrate 9 languages in one .th file with conflict-free namespaces."
      },
      {
        id: "custom-adapters",
        slug: "Universal-Call-Import-and-Adapters",
        label: "Universal .call()/.import() & Adapters",
        keywords: "import call adapter registerAdapter plugin zig ruby lua",
        summary: "Call external libraries directly and register custom language adapters."
      }
    ]
  },
  {
    group: "Security & Provenance",
    items: [
      {
        id: "security",
        slug: "OS-Sandbox-Allow",
        label: "OS Sandbox (allow)",
        keywords: "allow sandbox fs net exec permissions glob",
        summary: "Default-deny capability manifest for filesystem, network, and subprocess execution."
      },
      {
        id: "contracts",
        slug: "Contracts-and-Needs",
        label: "Contracts (requires/ensures) & needs()",
        keywords: "requires ensures contract needs capability effect",
        summary: "Runtime design-by-contract checks and per-function capability declarations."
      },
      {
        id: "provenance",
        slug: "Human-Signing",
        label: "Human Signing (th sign)",
        keywords: "sign verify keygen ed25519 human ai",
        summary: "Ed25519 AST-hash signatures so teams can distinguish human-verified code from AI drafts."
      },
      {
        id: "honeypot",
        slug: "Honeypot-Trap",
        label: "Honeypot (trap)",
        keywords: "trap canary challenge honeypot pow",
        summary: "Decoy trap endpoints and proof-of-work challenges for suspicious automation."
      }
    ]
  }
];

export const ALL_DOC_SECTIONS = DOC_GROUPS.flatMap((g) => g.items);

export const PERSONA_TRACKS = [
  {
    id: "js",
    title: "JS / TypeScript Dev",
    time: "3 min",
    desc: "Drop deterministic .th business math or React components into Next.js.",
    href: "/doc/Nextjs-and-React"
  },
  {
    id: "ml",
    title: "Python / ML Engineer",
    time: "5 min",
    desc: "Auto-manage .typehuman/venv with py.require() and call Rust/Zig for hot loops.",
    href: "/doc/Polyglot-and-Use"
  },
  {
    id: "agent",
    title: "AI Agent Builder",
    time: "4 min",
    desc: "Lock agent-generated code behind allow { ... } sandboxes and th sign provenance.",
    href: "/doc/OS-Sandbox-Allow"
  }
];

export const EXTRA_SEARCH_ROUTES = [
  { title: "Examples & Framework Cookbook (/examples)", category: "Examples", href: "/examples", keywords: "examples nextjs django python rust go framework plugin" },
  { title: "Math & Vector Symbols Palette (π, ∑, ∫, ∂, √, dot)", category: "Math", href: "/symbols", keywords: "pi sigma integral deriv sqrt dot symbols copy" },
  { title: "Interactive .th Playground", category: "Tools", href: "/playground", keywords: "playground run browser test matrix" },
  { title: "TypeHuman (.th) Arcade (/play)", category: "Games", href: "/play", keywords: "play snake tetris ladders race game arcade" },
  { title: "Community, Blogs & Roadmap (/community)", category: "Community", href: "/community", keywords: "community blog issues checklist ml weights security" },
  { title: "LLM & Agent Specification (/llm)", category: "AI Agents", href: "/llm", keywords: "llm llms.txt agent prompt spec" }
];
