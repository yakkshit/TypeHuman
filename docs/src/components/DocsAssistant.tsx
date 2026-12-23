"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageSquare, Send, X, Sparkles } from "lucide-react";
import { DOC_GROUPS } from "@/data/docsRegistry";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  href?: string;
}

const QA_KB: Array<{ match: RegExp; answer: string; href: string }> = [
  {
    match: /matrix|matrices|matmul|vector|dot|multiply/i,
    answer:
      "Multiply matrices and vectors naturally with `a * b` or `v1 · v2`! Example: `a = [[1,2],[3,4]]` and `b = [[5,6],[7,8]]`, then `print(a * b)`. Also supports `matrix.transpose()`, `matrix.det()`, and `matrix.identity(n)`.",
    href: "/doc/Matrices-and-Vectors"
  },
  {
    match: /class|oop|object|extend|inherit|constructor/i,
    answer:
      "TypeHuman supports clean OOP with `class`, `constructor`, `this`, `extends`, `new`, and `fn` methods. Example: `class Dog extends Animal { fn speak() -> str { return this.name } }`.",
    href: "/doc/Functions-and-Types"
  },
  {
    match: /tree|graph|queue|list|data structure/i,
    answer:
      "Built-in structures include `Tree(root)` (`.addChild()`, `.bfs()`, `.dfs()`), `Graph(directed)` (`.addEdge()`, `.bfs()`, `.shortestPath()`), `Queue()`, and `List()`.",
    href: "/doc/Lists-Queues-REST-and-MCP"
  },
  {
    match: /r\.run|python|rust|go|php|polyglot/i,
    answer:
      "Add `allow { exec: true }` and call `py.run(...)`, `r.run(...)`, `rust.run(...)`, `go.run(...)`, or `php.run(...)` directly inside your `.th` file.",
    href: "/examples"
  },
  {
    match: /update|upgrade|security|version|check|debug|graph|adapter/i,
    answer:
      "Run `th update` for the latest feature release, `th security-fix` for security patches, `th check` to validate ASTs, or `th doctor` to verify your runtimes.",
    href: "/doc/Updates-and-CLI"
  },
  {
    match: /next|tsx|react|component|framework/i,
    answer:
      "Run `th build widget.th --target=tsx` to emit a Next.js Client Component (`.th.tsx`), or `--target=ts` for TypeScript modules.",
    href: "/doc/Nextjs-and-React"
  },
  {
    match: /input|stdin|terminal|json/i,
    answer:
      "Use `name = input(\"Prompt: \")` to read from Terminal, and `json.parse()` / `json.pretty()` for JSON.",
    href: "/doc/JSON-and-Terminal-Input"
  }
];

export function DocsAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Ask me anything about TypeHuman (.th) — matrices, OOP, Tree/Graph, R/Python/Rust bridges, Next.js --target=tsx, or updates."
    }
  ]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput("");

    const kbHit = QA_KB.find((item) => item.match.test(q));
    let reply: ChatMessage;
    if (kbHit) {
      reply = { role: "assistant", text: kbHit.answer, href: kbHit.href };
    } else {
      const words = q.toLowerCase().split(/\s+/);
      const docHit = DOC_GROUPS.flatMap((g) => g.items).find((item) =>
        words.some((w) => w.length > 2 && `${item.label} ${item.keywords}`.toLowerCase().includes(w))
      );
      reply = docHit
        ? {
            role: "assistant",
            text: `Check "${docHit.label}" in the docs, or try it live in the Playground.`,
            href: `/doc/${docHit.slug}`
          }
        : {
            role: "assistant",
            text: "You can explore all recipes in /examples, test code in /playground, or propose a new syntax/feature on GitHub Issues!",
            href: "/examples"
          };
    }

    setMessages((prev) => [...prev, { role: "user", text: q }, reply]);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="flex h-96 w-[calc(100vw-2.5rem)] max-w-96 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
          <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-card-foreground">
              <Sparkles className="h-3.5 w-3.5" />
              TypeHuman Docs Assistant
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label="Close assistant"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="shadcn-scroll flex-1 space-y-2.5 overflow-y-auto p-3 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-lg px-3 py-2 leading-relaxed ${
                  m.role === "user"
                    ? "ml-8 bg-primary text-primary-foreground"
                    : "mr-6 border border-border bg-background text-foreground"
                }`}
              >
                <p>{m.text}</p>
                {m.href && (
                  <Link
                    href={m.href}
                    onClick={() => setOpen(false)}
                    className="mt-1 inline-block font-mono text-[11px] underline opacity-80 hover:opacity-100"
                  >
                    Open {m.href} →
                  </Link>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={handleSend} className="flex gap-1.5 border-t border-border p-2.5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about .th syntax, R, matrices..."
              className="flex-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-md bg-primary px-2.5 py-1.5 text-primary-foreground hover:opacity-90"
              aria-label="Send question"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-primary px-4 py-2.5 text-xs font-medium text-primary-foreground shadow-lg transition-transform hover:scale-105"
        >
          <MessageSquare className="h-4 w-4" />
          Ask .th
        </button>
      )}
    </div>
  );
}
