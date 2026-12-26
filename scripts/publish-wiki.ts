#!/usr/bin/env bun
/**
 * Publishes all 20 TypeHuman (.th) documentation pages + Home.md + _Sidebar.md
 * to the GitHub Wiki repository (https://github.com/yakkshit/TypeHuman.wiki.git).
 *
 * Usage:
 *   bun run scripts/publish-wiki.ts
 *
 * Note: GitHub creates TypeHuman.wiki.git only after you save the first page
 * in the GitHub Web UI (https://github.com/yakkshit/TypeHuman/wiki/_new).
 */

import { execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const WIKI_REMOTE = "https://github.com/yakkshit/TypeHuman.wiki.git";

const PAGES: Record<string, string> = {
  Home: `# TypeHuman (.th) Wiki

TypeHuman (\`.th\`) is a simple, TypeScript-like language built for the AI era. It blocks file, network, and shell access by default (\`allow {}\`), lets humans sign reviewed files (\`th sign\`), uses exact base-10 math (\`dec()\`), and calls Python, Rust, Zig, or C from one file.

Welcome to the official **TypeHuman (.th)** documentation wiki — rendered live on [typehuman.cedzlabs.com/doc](https://typehuman.cedzlabs.com/doc).

## Start Tracks
- **JS / TypeScript Dev:** [[Installation]] → [[Variables-and-Architecture]] → [[Functions-and-Types]] → [[Nextjs-and-React]] → [[Polyglot-and-Use]]
- **Python / ML Engineer:** [[Installation]] → [[Exact-Decimal-vs-Float]] → [[Matrices-and-Vectors]] → [[Polyglot-and-Use]] → [[Contracts-and-Needs]]
- **AI Agent Builder:** [[Installation]] → [[OS-Sandbox-Allow]] → [[Human-Signing]] → [[Lists-Queues-REST-and-MCP]] → [[Contracts-and-Needs]]
`,
  _Sidebar: `### Get Started
- [[Installation]]
- [[First-Program]]
- [[Updates-and-CLI]]
- [[Packages-and-AI-Skills]]
- [[Arcade-Formatter-and-Editor]]

### Language & Control Flow
- [[Variables-and-Architecture]]
- [[Functions-and-Types]]
- [[Control-Flow]]
- [[Strict-Equality-and-None]]

### Math, Matrices & Data
- [[Exact-Decimal-vs-Float]]
- [[Matrices-and-Vectors]]
- [[Math-and-Vector-Symbols]]
- [[JSON-and-Terminal-Input]]

### Frameworks & Polyglot
- [[Nextjs-and-React]]
- [[Lists-Queues-REST-and-MCP]]
- [[Polyglot-and-Use]]
- [[Universal-Call-Import-and-Adapters]]

### Security & Provenance
- [[OS-Sandbox-Allow]]
- [[Contracts-and-Needs]]
- [[Human-Signing]]
- [[Honeypot-Trap]]
`,
  Installation: `Install TypeHuman (\`.th\`) on macOS, Linux, or Windows.

## Option 1: npm / npx (Fastest)

\`\`\`bash
# Run immediately without global install
npx typehuman examples/hello.th

# Or install globally
npm install -g typehuman
th doctor
\`\`\`

## Option 2: Bun or Python pip

\`\`\`bash
bun add -g typehuman
# or
pip install typehuman
\`\`\`

## Option 3: macOS .dmg & Linux Binary

Download the latest installers from [GitHub Releases](https://github.com/yakkshit/TypeHuman/releases/latest):
- \`TypeHuman-macos-arm64.dmg\` (CLI)
- \`TypeHuman-VSCode-macos.dmg\` (VS Code & Cursor extension)
- \`th-linux-x64\` (static Linux binary)

Verify your installation:

\`\`\`bash
th --version
th doctor
\`\`\`
`,
  "First-Program": `Initialize a new \`.th\` project and run your first sandboxed program.

## 1. Initialize

\`\`\`bash
th init my-app
cd my-app
\`\`\`

## 2. Write \`main.th\`

\`\`\`th
allow { fs: false, net: false }

name = "TypeHuman"
print("Hello,", name)
\`\`\`

## 3. Run & Inspect

\`\`\`bash
th main.th
th check main.th
th explain main.th
\`\`\`
`,
  "Updates-and-CLI": `Complete CLI reference synced 1:1 with \`/llms.txt\`.

## Core Commands

| Command | Purpose |
| --- | --- |
| \`th <file.th>\` | Run a \`.th\` file inside its \`allow { ... }\` sandbox |
| \`th check <file.th>\` | Validate syntax, capabilities, and AST hash |
| \`th debug <file.th>\` | Run with Time & Space (heap delta) trace |
| \`th graph <file.th>\` | Emit deterministic Knowledge Graph JSON |
| \`th adapters\` | List installed polyglot language plugins |
| \`th edit <file.th>\` | Open terminal editor with \`th check\` on save |
| \`th fmt [--check] <file.th>\` | Format \`.th\` source consistently |
| \`th play [file.th]\` | Launch AST-aware Arcade |
| \`th doctor\` | Verify local runtimes (\`bun\`, \`python3\`, \`rustc\`, \`go\`, \`cc\`, \`zig\`, etc.) |
| \`th update\` | Update CLI/runtime to the latest feature release |
| \`th add <dir>\` / \`th pkgs\` / \`th remove <pkg>\` | Manage \`.th\` packages in \`.typehuman/pkgs/\` (zero \`postinstall\`, capability-audited) |
| \`th pkg init <name>\` / \`th pkg check [dir]\` | Scaffold and validate a \`.th\` package (\`th.json\`, \`index.th\`, \`test.th\`) |
| \`th skill init\` | Install compact \`< 4 KB\` \`O(1)\`-context AI \`SKILL.md\` into \`.agents/skills/typehuman/\` |
| \`th releases [version]\` | Show per-version release notes, new features, & fixes |
| \`th security-fix\` | Apply security & bug-fix patches only |
| \`th keygen\` / \`sign\` / \`verify\` | Ed25519 human provenance signatures |
`,
  "Packages-and-AI-Skills": `Create, validate, and install zero-\`postinstall\` \`.th\` packages and \`O(1)\`-context AI agent skills.

## 1. Creating a \`.th\` Package

\`\`\`bash
th pkg init my-math-pkg
cd my-math-pkg
th test test.th     # run package tests
th pkg check .      # validate th.json, TH001-TH023, allow {}, & AST hash
th sign index.th    # attach Ed25519 human provenance signature
\`\`\`

## 2. Installing & Importing Packages

\`\`\`bash
th add ./my-math-pkg
th pkgs
\`\`\`

\`\`\`th
use math from "my-math-pkg"
print(math.addExact("0.1", "0.2")) // "0.3"
\`\`\`

\`th add\` installs into \`.typehuman/pkgs/\` with zero \`postinstall\` scripts and blocks identical package ASTs (\`DuplicatePackageError\`) and duplicate function bodies (\`DuplicateFunctionError\`).

## 3. \`O(1)\` AI Agent Skill (\`th skill init\`)

\`\`\`bash
th skill init
\`\`\`

Installs \`.agents/skills/typehuman/SKILL.md\` (\`< 4 KB\`, also hosted at [typehuman.cedzlabs.com/skill.md](https://typehuman.cedzlabs.com/skill.md)) so AI coding agents follow \`.th\` rules without context bloat.
`,
  "Arcade-Formatter-and-Editor": `TypeHuman ships with built-in developer tools out of the box.

## Terminal Editor (\`th edit\`)

\`\`\`bash
th edit app.th
\`\`\`

Creates a sandboxed template if the file doesn't exist and runs \`th check\` automatically on save.

## Formatter (\`th fmt\`)

\`\`\`bash
th fmt app.th
th fmt --check app.th
\`\`\`

## Developer Arcade (\`th play\`)

\`\`\`bash
th play app.th
\`\`\`

Turns your file's AST into Snake, Tetris, Snakes & Ladders, and Polyglot Race — or play in your browser at \`/play\`.
`,
  "Variables-and-Architecture": `TypeHuman eliminates \`var\`/\`let\`/\`const\` confusion.

## Direct Assignment

\`\`\`th
allow { fs: false, net: false }

x = 10
name = "VEGA"
\`\`\`

The compiler infers immutability by default and tracks reassignments safely. \`var\` is banned (\`TH001\`).

## No Semicolons Required

Canonical \`.th\` code omits semicolons for clean, readable diffs.
`,
  "Functions-and-Types": `Write explicit, readable function signatures without \`any\`.

## Functions

\`\`\`th
fn momentum(mass: float, velocity: float) -> float {
  return mass * velocity
}
\`\`\`

## Supported Primitive Types

- \`int\` — whole integers
- \`float\` — IEEE-754 floating point
- \`decimal\` — exact base-10 decimal (\`dec()\`)
- \`str\` — UTF-8 strings
- \`bool\` — \`true\` / \`false\`

\`any\` is banned (\`TH007\`) to keep builds deterministic.

## Classes & OOP

\`\`\`th
class Agent {
  constructor(name: str) {
    this.name = name
  }
  fn greet() -> str {
    return "Hello, " + this.name
  }
}
\`\`\`
`,
  "Control-Flow": `Clean, predictable control flow with zero legacy fallthrough traps.

## \`for .. of\` and \`1..10\` Ranges

\`\`\`th
allow { fs: false, net: false }

for (item of [10, 20, 30]) {
  print("Item:", item)
}

for (i in 1..3) {
  print("Step:", i)
}
\`\`\`

\`\`\`text
▷ OUTPUT
Item: 10
Item: 20
Item: 30
Step: 1
Step: 2
Step: 3
\`\`\`

## \`while\`, \`repeat\`, \`unless\`, and \`when\`

\`\`\`th
repeat 3 times {
  print("ping")
}

unless ready {
  stop("Not ready")
}

label = when(code, [[200, "OK"], [404, "Not Found"]], "Unknown")
\`\`\`
`,
  "Strict-Equality-and-None": `TypeHuman removes JavaScript's \`==\` vs \`===\` and \`null\` vs \`undefined\` traps.

## Always-Strict \`==\`

- \`==\` is always strict equality (no type coercion).
- \`===\` is banned (\`TH004\`).

## Unified \`none\`

Use \`none\` for empty values. \`null\` and \`undefined\` are banned (\`TH006\`).

\`\`\`th
user = findUser(id) or stop("User missing")
\`\`\`
`,
  "Exact-Decimal-vs-Float": `Avoid \`0.1 + 0.2 = 0.30000000000000004\` in financial, billing, and scientific code.

## Exact Base-10 Math with \`dec()\`

\`\`\`th
price = dec("0.1").add("0.2")
print("Total:", price.toString()) // 0.3
print("Exact?", price.eq("0.3"))   // true
\`\`\`

Use \`float\` when you explicitly want IEEE-754 hardware speed, and \`dec()\` whenever base-10 exactness matters.
`,
  "Matrices-and-Vectors": `Linear algebra is built directly into TypeHuman.

## Matrix Multiplication (\`a * b\`)

\`\`\`th
a = [[1, 2], [3, 4]]
b = [[5, 6], [7, 8]]

product = a * b
print(json.pretty(product))
\`\`\`

## Matrix & Vector Helpers

- \`matrix.mul(A, B)\`, \`matrix.add(A, B)\`
- \`matrix.transpose(A)\`, \`matrix.det(A)\`, \`matrix.identity(n)\`
- \`dot(v1, v2)\` / \`vector.dot(v1, v2)\`, \`vector.norm(v)\`
`,
  "Math-and-Vector-Symbols": `Write math the way it appears on paper, with full ASCII fallbacks.

| Symbol | ASCII Equivalent | Meaning |
| --- | --- | --- |
| \`π\` | \`PI\` | Pi constant |
| \`τ\` | \`TAU\` | 2 * Pi |
| \`∑(arr)\` | \`sum(arr)\` | Array summation |
| \`∫(fn, a, b)\` | \`integrate(fn, a, b)\` | Numerical integral |
| \`∂(fn, x)\` | \`deriv(fn, x)\` | Numerical derivative |
| \`√(x)\` | \`sqrt(x)\` | Square root |
| \`≠\`, \`≤\`, \`≥\` | \`!=\`, \`<=\`, \`>=\` | Comparisons |
`,
  "JSON-and-Terminal-Input": `Parse JSON safely and prompt users interactively in the terminal.

## JSON

\`\`\`th
raw = '{"name":"VEGA","ok":true}'
data = json.parse(raw)
print(json.pretty(data))
\`\`\`

## Terminal \`input()\`

\`\`\`th
name = input("Your name: ")
print("Welcome,", name)
\`\`\`
`,
  "Nextjs-and-React": `Compile deterministic \`.th\` logic or \`.thx\` (TypeHuman + JSX) components directly into Next.js and React.

## 1. Write a \`.thx\` Component or \`.th\` Logic

\`\`\`tsx
// HeroCard.thx
allow { fs: false, net: false }

export fn HeroCard(title: str) {
  return <section className="rounded-xl border p-6">{title}</section>
}
\`\`\`

## 2. Build for TypeScript, React, \`.thx\`, or Next.js API Route

\`\`\`bash
th build HeroCard.thx                  # -> HeroCard.tsx (React component)
th build pricing.th --target=ts        # -> pricing.th.ts
th build pricing.th --target=react     # -> pricing.th.tsx
th build quote.th --target=nextjs-api  # -> quote.route.ts (GET + POST)
\`\`\`

## 3. Import in \`app/page.tsx\` or \`app/api/quote/route.ts\`

\`\`\`ts
import { HeroCard } from "./HeroCard"
\`\`\`

## 4. XSS-Safe Native Tailwind Helpers (\`ui.*\`)

\`\`\`th
html = ui.page("Dashboard", ui.card("Revenue", dec("19.99").mul("3").toString()))
\`\`\`
`,
  "Lists-Queues-REST-and-MCP": `Built-in data structures, HTTP routes, and Model Context Protocol (MCP) tools.

## Data Structures

- \`Queue([1, 2])\` — \`enqueue\`, \`dequeue\`, \`peek\`, \`size\`
- \`List([1, 2])\` — \`push\`, \`pop\`, \`get\`, \`map\`, \`filter\`
- \`Tree(root)\`, \`Graph(directed)\`, \`BTree(order)\` — with \`.render()\`

## REST API & MCP Server

\`\`\`th
allow { net: true }

mcp.tool("quote", "Calculate exact quote", (args) => {
  return { total: dec("29.99").mul(args.qty).toString() }
})

api.route("GET", "/health", () => ({ ok: true }))
api.serve(3000)
\`\`\`
`,
  "Polyglot-and-Use": `Orchestrate **9 languages** from one \`.th\` file: Python, Rust, Go, C, C++20, PHP, R, C#/.NET, and TypeScript (plus Zig).

## Native Safe \`.th\` Packages (\`.typehuman/pkgs/\`)

Install \`.th\` packages **without \`npm install\` or \`postinstall\` scripts**:

\\\`\\\`\\\`bash
# 1. Install a package into .typehuman/pkgs/ (audited & locked in .typehuman/th.lock.json)
th add ./packages/th-dungeon

# 2. List installed packages, AST hashes, and capabilities
th pkgs

# 3. Import in your .th file
use dungeon from "@typehuman/dungeon"
dungeon.startDungeon("Yakkshit")
\\\`\\\`\\\`

To remove a package:

\\\`\\\`\\\`bash
th remove @typehuman/dungeon
\\\`\\\`\\\`

## Python with Isolated \`.typehuman/venv\`

\`\`\`th
allow { exec: true }

py.require(["numpy"])
score = py.run("return sum(x * x for x in data['n'])", { n: [1, 2, 3, 4] })
print("Score:", score)
\`\`\`

## Rust, Go, C, C++20, PHP, R, .NET, Zig

\`\`\`th
allow { exec: true }

print(rust.call("i64::abs", -42))
print(go.import("math").Sqrt(16))
print(c.import("math.h").sqrt(25))
\`\`\`
`,
  "Universal-Call-Import-and-Adapters": `Call external libraries directly with \`.import()\` and \`.call()\`, or register custom language adapters.

## Direct Imports

\`\`\`th
allow { exec: true }

pyMath = py.import("math")
print(pyMath.factorial(5))
\`\`\`

## Inspect Installed Adapters

\`\`\`bash
th adapters
\`\`\`
`,
  "OS-Sandbox-Allow": `Every \`.th\` file runs in a default-deny OS capability sandbox.

## Capability Manifest

\`\`\`th
allow {
  fs: "./data",
  net: false,
  exec: false
}
\`\`\`

- \`fs\`: \`false\`, \`true\`, or a scoped path prefix like \`"./data"\`
- \`net\`: \`false\` or \`true\` (gates \`rest.get\`, \`api.serve\`)
- \`exec\`: \`false\` or \`true\` (gates \`py\`, \`rust\`, \`go\`, \`c\`, \`cpp\`, \`php\`, \`r\`, \`dotnet\`, \`zig\`)
`,
  "Contracts-and-Needs": `Enforce runtime preconditions, postconditions, and per-function capability effects.

## Design-by-Contract

\`\`\`th
fn charge(amount: decimal) -> decimal {
  requires(dec(amount).gt("0"), "Amount must be positive")
  result = dec(amount).mul("1.08")
  ensures(result, (v) => dec(v).gt("0"), "Total must be positive")
  return result
}
\`\`\`

## Per-Function \`needs()\`

\`\`\`th
fn fetchFeed() {
  needs("net")
  return rest.get("https://api.example.com/status")
}
\`\`\`

If \`allow { net: false }\`, \`th check\` rejects \`needs("net")\` with \`TH020\`.
`,
  "Human-Signing": `Bind your Ed25519 key to a file's AST hash so teams can distinguish human-verified code from unreviewed AI drafts.

## 1. Generate a Human Key

\`\`\`bash
th keygen
\`\`\`

## 2. Sign a \`.th\` File

\`\`\`bash
th sign app.th
\`\`\`

## 3. Verify & Explain

\`\`\`bash
th verify app.th
th explain app.th
\`\`\`

Signatures are stored in \`.typehuman/sigs/\` and verified against the canonical AST hash.
`,
  "Honeypot-Trap": `Protect endpoints from automated scrapers using \`@typehuman/honeypot\`.

## Features

- Canary routes & decoy responses
- Proof-of-work challenges for suspicious bots
- Works alongside \`allow { net: true }\` in \`api.route()\`
`,
  "Trees-and-Graphs": `Built-in \`Tree(root)\` and \`Graph(directed)\` with BFS, shortest path, and ASCII visualization.

\`\`\`th
allow { fs: false, net: false }

g = Graph(true)
g.addEdge("start", "mid")
g.addEdge("mid", "goal")
print(g.shortestPath("start", "goal"))
print(g.render())
\`\`\`
`,
  "BTree-and-Tables": `Self-balancing \`BTree(order)\` indexes and bounded \`table(rows, { offset, limit })\` inspection.

\`\`\`th
allow { fs: false, net: false }

bt = BTree(3)
bt.insert(10)
bt.insert(20)
bt.insert(5)
print(bt.render())
\`\`\`
`,
  "Safe-Visual-Pointers": `Safe visual pointers (\`p -> target\`), pipes (\`|>\`), and parameterized \`db.query()\` — with **zero null-pointer dereferences**.

## Why Safe Visual Pointers?

Unlike raw C pointers that can point to freed memory or \`NULL\`, a \`.th\` pointer is bound at compile time and checked against \`none\`:

\`\`\`th
allow { fs: false, net: false }

score = 42
ptr -> score
print("Target value:", ptr.value())
\`\`\`

\`\`\`text
▷ OUTPUT
Target value: 42
\`\`\`

## Pipes (\`|>\`) & Parameterized \`db.query()\`

\`\`\`th
result = [1, 2, 3] |> sum
print("Sum:", result)

// Parameterized SQL (prevents SQL injection)
rows = db.query("SELECT * FROM users WHERE id = ?", [1])
\`\`\`
`,
  Concurrency: `Run independent tasks concurrently with \`parallel()\` and compile-time \`TH022\` data-race detection.

\`\`\`th
allow { fs: false, net: false }

results = parallel([() => 1 + 1, () => 2 + 2])
print(results)
\`\`\`
`,
  "Reactivity-and-Diagnostics": `Track state thresholds with \`watch()\`, cache pure functions with \`memo()\`, and profile with \`time()\` and \`trace()\`.

\`\`\`th
allow { fs: false, net: false }

balance = watch(10, (v) => {
  if (v < 5) { print("Low balance alert!") }
})
balance.set(3)
\`\`\`
`,
  "Time-and-Space-Complexity": `TypeHuman tracks **Time & Space Complexity** automatically for both **Humans** and **LLMs**.

## 1. Static Complexity (\`th graph\`) & Live Heap Trace (\`th debug\`)

\`\`\`bash
th graph app.th   # Static O(1) / O(n) / O(n²) per function
th debug app.th   # Live millisecond timings + heap space delta (KB)
\`\`\`

## 2. Built-In Complexity Cheat Sheet (Human & LLM Guide)

| Feature | Time | Space | When to Use |
| --- | --- | --- | --- |
| \`x = 10\`, \`dec()\` | \`O(1)\` | \`O(1)\` | Exact variables & billing math |
| \`∑(arr)\`, \`sum(arr)\` | \`O(n)\` | \`O(1)\` | Linear sums (avoid nested loops) |
| \`Queue.enqueue/dequeue\` | \`O(1)\` | \`O(n)\` | Task & message pipelines |
| \`BTree(order)\` | \`O(log n)\` | \`O(n)\` | Sorted range lookups & indexing |
| \`Graph.bfs()\` | \`O(V + E)\` | \`O(V)\` | Shortest paths & dependency graphs |
| \`matrix.mul(A, B)\` | \`O(n³)\` | \`O(n²)\` | Small/medium matrices (offload huge to \`rust.run\`) |
| \`memo(fn)\` | \`O(1)\` hit | \`O(k)\` | Cache repeated pure function calls |
| \`parallel([...])\` | \`O(max)\` | \`O(p)\` | Independent I/O or pure tasks (\`TH022\` race-checked) |
`,
  "Plain-English-Sugar": `Readable control-flow sugar: \`repeat N times\`, \`1..10\` inclusive ranges, \`unless\`, \`when()\`, \`|>\`, and \`or stop()\`.

\`\`\`th
allow { fs: false, net: false }

repeat 3 times {
  print("ping")
}
\`\`\`
`,
  "ML-Weight-Inspector": `Inspect neural network weight arrays with human labels using \`inspectWeights(weights, labels, threshold)\`.

\`\`\`th
allow { fs: false, net: false }

inspectWeights([0.5754, 0.0002], ["trend_slope", "noise_neuron"], 0.01)
\`\`\`
`,
  "Classes-and-OOP": `Object-oriented \`class\`, \`constructor\`, \`extends\`, and \`super()\`.

\`\`\`th
class Robot {
  constructor(name: str) {
    this.name = name
  }
  fn speak() -> str {
    return this.name + " ready"
  }
}
\`\`\`
`,
  "Error-Codes": `Complete reference of TypeHuman compiler & sandbox diagnostics.

| Code | Meaning | Fix |
| --- | --- | --- |
| \`TH001\` | \`var\` is banned | Use \`x = 10\` |
| \`TH004\` | \`===\` is banned | Use \`==\` (always strict) |
| \`TH006\` | \`null\` / \`undefined\` banned | Use \`none\` |
| \`TH007\` | \`any\` type banned | Use explicit type |
| \`TH020\` | Capability denied | Declare in \`allow { ... }\` |
| \`TH022\` | Data-race hazard in \`parallel()\` | Remove shared write→read |
| \`TH023\` | Python \`def\` syntax used | Use \`fn name()\` |
`,
  "Testing-and-Fuzzing": `Run deterministic unit tests with \`th test\`. Property-based fuzzing (\`th test --fuzz\`, Issue #26) and AST-hash caching (Issue #25) are on the roadmap.
`,
  FAQ: `## Why not prompt raw English directly to machine code?
Natural language is ambiguous — two runs produce different behavior. \`.th\` compiles deterministic, auditable code.

## Why not invent a closed ecosystem?
New languages stall without libraries. TypeHuman orchestrates npm, PyPI, Cargo, Go, and Composer from one file.

## How is TypeHuman (.th) different from WebAssembly (Wasm)?
**WebAssembly** is a low-level binary instruction format (a compilation target for C/Rust inside browsers or edge workers). **TypeHuman (\`.th\`)** is a high-level, human-readable orchestration language with built-in base-10 \`dec()\` math, \`allow { fs, net, exec }\` sandboxing, Ed25519 AST provenance (\`th sign\`), and direct bridges to Python ML, Rust, Go, C, C++20, PHP, R, C#, and Zig. They complement each other — \`.th\` orchestrates native & ML ecosystems, whereas Wasm runs isolated compute modules.
`,
  Glossary: `- **Capability Sandbox:** Default-deny \`allow { fs, net, exec }\` manifest at the top of every \`.th\` file.
- **AST Hash:** Deterministic SHA-256 fingerprint of a file's parsed syntax tree.
- **Human Provenance:** Ed25519 signature created by \`th sign\` binding a human key to the AST hash.
- **Float Drift:** Rounding error from IEEE-754 binary floats (e.g. \`0.1 + 0.2 = 0.30000000000000004\`), solved by \`dec()\`.
`
};

try {
  execSync(`git ls-remote ${WIKI_REMOTE}`, { stdio: "ignore" });
} catch {
  console.error(
    `[publish-wiki] ${WIKI_REMOTE} is not initialized yet.\n` +
      `Please create and save any initial page once at:\n` +
      `  https://github.com/yakkshit/TypeHuman/wiki/_new\n` +
      `Then re-run: bun run scripts/publish-wiki.ts`
  );
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), "th-wiki-"));
try {
  execSync(`git clone ${WIKI_REMOTE} "${dir}"`, { stdio: "inherit" });
  for (const [slug, content] of Object.entries(PAGES)) {
    writeFileSync(join(dir, `${slug}.md`), content, "utf8");
  }
  execSync(`git -C "${dir}" add -A`, { stdio: "inherit" });
  const status = execSync(`git -C "${dir}" status --porcelain`).toString().trim();
  if (!status) {
    console.log("[publish-wiki] Wiki is already up to date.");
  } else {
    execSync(`git -C "${dir}" commit -m "docs: publish 20 TypeHuman wiki pages + Home + Sidebar"`, {
      stdio: "inherit"
    });
    execSync(`git -C "${dir}" push origin master || git -C "${dir}" push origin main`, {
      stdio: "inherit"
    });
    console.log(`[publish-wiki] Published ${Object.keys(PAGES).length} wiki pages!`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
