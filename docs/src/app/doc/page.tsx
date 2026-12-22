import Link from "next/link";
import { ScrollArea } from "@/components/ScrollArea";
import { SymbolPalette } from "@/components/SymbolPalette";
import { ArrowRight } from "lucide-react";

const LESSONS = [
  {
    id: "step-0",
    step: "Step 00",
    title: "Installation (macOS, Linux, npx & pip)",
    summary:
      "Install the standalone `th` CLI + Desktop IDE on macOS or Linux, or run directly via Bun / npx / Python.",
    code: `# 1. Clone & build standalone \`th\` binary (macOS & Linux)
git clone https://github.com/yakkshit/TypeHuman.git
cd TypeHuman && bun install && bun run compile
sudo ln -sf "$(pwd)/bin/th" /usr/local/bin/th

# 2. Verify installation
th --help
th examples/hello.th`,
    note: "Also works via `npx typehuman hello.th` (JS/TS) or `pip install typehuman` (Python)."
  },
  {
    id: "step-1",
    step: "Step 01",
    title: "Your First Program (Print & Run)",
    summary:
      "No boilerplate, no main() ceremony. Create a file called hello.th and run it with `th hello.th`.",
    code: `// My first TypeHuman program
print("Hello, TypeHuman!")`,
    note: "Run in terminal: `th hello.th`"
  },
  {
    id: "step-2",
    step: "Step 02",
    title: "How to Declare Variables (x = 10 or let / const)",
    summary:
      "Write variables just like math class: `name = value`. TypeHuman automatically infers immutability—and `let` / `const` also work if you're bringing existing JS/TS code.",
    code: `age = 17
name = "Aarav"
score = 95

// Changing a variable later just works:
score = score + 5
print(name, "scored", score)`,
    note: "Only `var` is blocked. Both `x = 10` and `let`/`const` work seamlessly."
  },
  {
    id: "step-3",
    step: "Step 03",
    title: "How to Write Functions (fn)",
    summary:
      "Use `fn`, list inputs with their types (`int`, `float`, `decimal`, `str`, `bool`), and use `->` for what comes back.",
    code: `fn kineticEnergy(mass: float, velocity: float) -> float {
  return 0.5 * mass * velocity * velocity
}

ke = kineticEnergy(4, 10)
print("Kinetic Energy (J):", ke)`,
    note: "Types keep your program predictable and help your IDE show Time & Space complexity."
  },
  {
    id: "step-4",
    step: "Step 04",
    title: "Exact Math (decimal) vs Fast Science Math (float)",
    summary:
      "In JavaScript and Python, `0.1 + 0.2` gives `0.30000000000000004`! Use `dec(...)` whenever you need 100% exact base-10 math (money, marks, counting). Use `float` for physics/ML.",
    code: `// Exact math (never drifts)
total = dec("0.1").add("0.2")
print("Exact:", total.toString(), "==", total.eq("0.3"))

// Fast hardware float for physics
gravity = 9.81`,
    note: "Always use `dec(...)` for prices, averages, or anything where 0.00000000000000004 would fail a test."
  },
  {
    id: "step-5",
    step: "Step 05",
    title: "Equality (==) and Empty Values (none)",
    summary:
      "There is only ONE equality symbol: `==` (always strict, never `===`). And there is only ONE empty value: `none` (never `null` or `undefined`).",
    code: `marks = 100
passed = (marks == 100)
bonus = none

print("Passed?", passed)
print("Bonus is empty?", bonus == none)`,
    note: "No hidden conversions: `\"5\" == 5` is always `false`."
  },
  {
    id: "step-6",
    step: "Step 06",
    title: "Decisions (if) & Loops (for)",
    summary:
      "Control what your program does step by step using simple `if / else` and `for` loops.",
    code: `fn sumUpTo(n: int) -> int {
  total = 0
  for (i = 1; i <= n; i = i + 1) {
    total = total + i
  }
  return total
}

print("Sum 1..5 =", sumUpTo(5))`,
    note: "Run `th graph` or `th debug` to see the loop's O(n) time estimate and live memory usage."
  },
  {
    id: "step-7",
    step: "Step 07",
    title: "Security First (allow { ... })",
    summary:
      "By default, a `.th` file cannot touch your files or the internet. Declare `allow { ... }` at the top of your file to grant only what is needed.",
    code: `allow { fs: "./data", net: false }

// Allowed because ./data is permitted:
// notes = os.readText("./data/notes.txt")

print("Safely sandboxed!")`,
    note: "If code tries to read outside `./data`, TypeHuman blocks it with a clear CapabilityError."
  },
  {
    id: "step-8",
    step: "Step 08",
    title: "Use Python ML & Rust Speed Together + Sign Your Code",
    summary:
      "Call Python (`py.run`) for math/ML and Rust (`rust.run`) for native speed in the same file. Then sign your finished file with `th sign` so reviewers know a human verified it.",
    code: `allow { fs: false, net: false }

squares = py.run("return [x*x for x in data['nums']]", { nums: [1, 2, 3, 4] })
print("From Python:", squares)`,
    note: "Run `th debug file.th` for timings & memory, or `th keygen` then `th sign file.th` to lock your human signature."
  },
  {
    id: "step-9",
    step: "Step 09",
    title: "Natural Math Symbols (π, PI, ≠, ≤, ≥)",
    summary:
      "Write math the way it looks in your textbook! Use `π` or `PI`, `≠` (not equal), `≤` (less or equal), and `≥` (greater or equal).",
    code: `fn circleArea(r: float) -> float {
  return π * r * r
}

area = circleArea(5)
print("Area:", area)
print("Valid?", area ≥ 78 && area ≠ 0)`,
    note: "TypeHuman supports both Unicode symbols (`π`, `≠`, `≤`, `≥`) and ASCII (`PI`, `!=`, `<=`, `>=`)."
  },
  {
    id: "step-10",
    step: "Step 10",
    title: "Multi-Language Plugins (py, rust, go & th adapters)",
    summary:
      "Every language adapter plugs into one registry (`LanguageAdapter`). Run `th adapters` to list installed plugins, or call `py.run`, `rust.run`, and `go.run` inside `.th`.",
    code: `allow { fs: false, net: false }

// Python ML/Data
pyVal = py.run("return sum([1, 2, 3])")

// Native Rust (cached binary)
rustVal = rust.run("println!(\\"from rust\\");")

// Native Go (cached binary)
goVal = go.run("fmt.Println(\\"from go\\")")

print(pyVal, rustVal, goVal)`,
    note: "Existing Java, PHP, Go, Python, and JS apps can also call `.th` via `th run --json`."
  },
  {
    id: "step-11",
    step: "Step 11",
    title: "Use .th Inside Existing Next.js, Rust & Backend Apps",
    summary:
      "Two clear directions: Outbound (`.th` calling `py.run`, `rust.run`, `go.run`, `php.run`) and Inbound (existing apps calling `.th` via `th build --target=ts`, `pip`, `rust-typehuman`, or `th run --json`). Use `use alias from \"pkg\"` to prevent symbol conflicts.",
    code: `# 1. Next.js / React / Vite: compile .th into an importable .ts module
th build logic.th --target=ts
# -> imports cleanly: import { momentum } from "./logic.th";

# 2. Namespaced .th library imports (zero symbol collisions)
# use math from "my-th-math"
# print(math.triple(4))

# 3. Check environment & explain any file safely before running
th doctor
th explain examples/hello.th`,
    note: "Use `th build --target=ts` for Next.js Server Actions/API routes, and `rust-typehuman` / `py-typehuman` / `go-typehuman` for backend services."
  },
  {
    id: "step-12",
    step: "Step 12",
    title: "Lists, Queues, REST Endpoints & MCP Tools",
    summary:
      "Build full backends and AI agent tools directly in `.th` using built-in `List()`, `Queue()` (O(1) FIFO), `api.route()` / `api.serve()`, and `mcp.tool()`.",
    code: `allow { net: true, fs: false }

// 1. Lists & O(1) FIFO Queues
tasks = List(["parse", "verify"])
q = Queue(["job-1", "job-2"])
q.enqueue("job-3")
print("Next job:", q.dequeue(), "Remaining:", q.size())

// 2. REST Endpoint (requires allow { net: true })
api.route("GET", "/health", () => ({ ok: true, service: "typehuman" }))
// api.serve(3000)

// 3. MCP Tool directly in .th
mcp.tool("momentum", "Compute p = m * v", (args) => args.m * args.v)
print("MCP tools:", mcp.list())`,
    note: "Also built in: `trap.canary()` & `trap.challenge()` for anti-scraping honeypots."
  }
];

export default function DocPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-10 border-b border-border pb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Step-by-Step Guide
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Learn TypeHuman (.th) from Scratch
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          A clear, structured guide from installation to polyglot execution—with
          zero legacy JavaScript or C++ boilerplate.
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Sticky Sidebar with Shadcn ScrollArea */}
        <aside className="lg:col-span-3">
          <div className="sticky top-20 rounded-xl border border-border bg-card p-4">
            <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Curriculum
            </p>
            <ScrollArea maxHeight="max-h-[65vh]">
              <nav className="space-y-1 pr-2">
                {LESSONS.map((lesson) => (
                  <a
                    key={lesson.id}
                    href={`#${lesson.id}`}
                    className="block rounded-md px-2.5 py-2 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <span className="font-mono text-[10px] opacity-70">
                      {lesson.step}
                    </span>
                    <div className="font-medium text-card-foreground">
                      {lesson.title}
                    </div>
                  </a>
                ))}
              </nav>
            </ScrollArea>
          </div>
        </aside>

        {/* Step-by-step Content */}
        <div className="space-y-8 lg:col-span-9">
          {LESSONS.map((lesson) => (
            <section
              key={lesson.id}
              id={lesson.id}
              className="scroll-mt-20 rounded-xl border border-border bg-card p-6"
            >
              <div className="mb-2 font-mono text-xs text-muted-foreground">
                {lesson.step}
              </div>
              <h2 className="mb-2 text-xl font-semibold text-card-foreground">
                {lesson.title}
              </h2>
              <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
                {lesson.summary}
              </p>

              <ScrollArea maxHeight="max-h-64">
                <pre className="rounded-lg border border-border bg-background p-4 font-mono text-xs sm:text-[13px] text-foreground">
                  <code>{lesson.code}</code>
                </pre>
              </ScrollArea>

              <p className="mt-3 text-xs font-mono text-muted-foreground">
                {lesson.note}
              </p>
            </section>
          ))}

          {/* Click-to-Copy Math Symbol Palette */}
          <section className="scroll-mt-20 rounded-xl border border-border bg-card p-6 space-y-4">
            <div>
              <div className="mb-1 font-mono text-xs text-muted-foreground">
                Quick Reference
              </div>
              <h2 className="text-xl font-semibold text-card-foreground">
                Click-to-Copy Math &amp; Vector Symbols
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Click any symbol to copy it straight into your `.th` file—or
                use its ASCII alias on any keyboard.
              </p>
            </div>
            <SymbolPalette />
          </section>

          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-muted/40 p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Ready to try it yourself?
              </h3>
              <p className="text-sm text-muted-foreground">
                Test your first `.th` program in the browser playground right
                now.
              </p>
            </div>
            <Link
              href="/playground"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Open Playground
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
