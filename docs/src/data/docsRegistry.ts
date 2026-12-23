export interface DocNavItem {
  id: string;
  label: string;
  keywords: string;
}

export interface DocNavGroup {
  group: string;
  items: DocNavItem[];
}

export const DOC_GROUPS: DocNavGroup[] = [
  {
    group: "Get Started",
    items: [
      { id: "install", label: "Installation", keywords: "install npm bun pip dmg vscode cursor antigravity windows" },
      { id: "quickstart", label: "First Program", keywords: "hello world th init run" },
      { id: "updates", label: "Updates & CLI (th update)", keywords: "update upgrade security patch ide repl doctor version" },
      { id: "play-fmt-edit", label: "Arcade, Formatter & Editor", keywords: "play snake tetris ladders race fmt format edit terminal" }
    ]
  },
  {
    group: "Language & Control Flow",
    items: [
      { id: "variables", label: "Variables & Architecture", keywords: "var let const variable memory scope" },
      { id: "functions", label: "Functions & Types", keywords: "fn return types int float decimal" },
      { id: "control-flow", label: "Loops, If/Else & Switch", keywords: "for while loop if else switch case break" },
      { id: "equality", label: "Strict == & none", keywords: "equality == === null undefined none" }
    ]
  },
  {
    group: "Math, Matrices & Data",
    items: [
      { id: "math", label: "Exact Decimal vs Float", keywords: "decimal float 0.1 0.2 dec div" },
      { id: "matrices", label: "Matrices & Vectors (a * b)", keywords: "matrix matmul multiply transpose det vector dot scalar" },
      { id: "symbols", label: "Math & Vector Symbols", keywords: "pi sigma integral deriv sqrt dot symbols" },
      { id: "json-input", label: "JSON & Terminal input()", keywords: "json parse stringify pretty input stdin prompt" }
    ]
  },
  {
    group: "Frameworks & Polyglot",
    items: [
      { id: "nextjs", label: "Next.js & React (.tsx)", keywords: "nextjs react tsx component build target" },
      { id: "frameworks", label: "Lists, Queues, REST & MCP", keywords: "list queue rest api mcp tool server" },
      { id: "polyglot", label: "Polyglot & Namespaced use", keywords: "python rust go php java django use from" },
      { id: "custom-adapters", label: "Universal .call()/.import() & Custom Adapters", keywords: "import call adapter registerAdapter plugin zig ruby lua" }
    ]
  },
  {
    group: "Security & Provenance",
    items: [
      { id: "security", label: "OS Sandbox (allow)", keywords: "allow sandbox fs net exec permissions glob" },
      { id: "contracts", label: "Contracts (requires/ensures) & needs()", keywords: "requires ensures contract needs capability effect" },
      { id: "provenance", label: "Human Signing (th sign)", keywords: "sign verify keygen ed25519 human ai" },
      { id: "honeypot", label: "Honeypot (trap)", keywords: "trap canary challenge honeypot pow" }
    ]
  }
];

export const ALL_DOC_SECTIONS = DOC_GROUPS.flatMap((g) => g.items);

export const EXTRA_SEARCH_ROUTES = [
  { title: "Examples & Framework Cookbook (/examples)", category: "Examples", href: "/examples", keywords: "examples nextjs django python rust go framework plugin" },
  { title: "Math & Vector Symbols Palette (π, ∑, ∫, ∂, √, dot)", category: "Math", href: "/symbols", keywords: "pi sigma integral deriv sqrt dot symbols copy" },
  { title: "Interactive .th Playground", category: "Tools", href: "/playground", keywords: "playground run browser test matrix" },
  { title: "TypeHuman (.th) Arcade (/play)", category: "Games", href: "/play", keywords: "play snake tetris ladders race game arcade" },
  { title: "Community, Blogs & Roadmap (/community)", category: "Community", href: "/community", keywords: "community blog issues checklist ml weights security" },
  { title: "LLM & Agent Specification (/llm)", category: "AI Agents", href: "/llm", keywords: "llm llms.txt agent prompt spec" }
];
