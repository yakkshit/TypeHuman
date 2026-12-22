"use client";

import { useState } from "react";
import { Check, Copy, Play } from "lucide-react";
import { ScrollArea } from "@/components/ScrollArea";

const TABS = [
  {
    id: "hello",
    label: "hello.th",
    command: "th examples/hello.th",
    code: `allow { net: false, fs: false }

fn momentum(mass: float, velocity: float) -> float {
  result = mass * velocity
  return result
}

p = momentum(10, 4.5)
print("Momentum:", p)
print("Is 45?", p == 45)`,
    output: `Momentum: 45
Is 45? true`
  },
  {
    id: "polyglot",
    label: "polyglot.th",
    command: "th debug examples/phase2_polyglot.th",
    code: `allow { fs: false, net: false }

// Exact base-10 math (no 0.30000000000000004)
price = dec("0.1").add("0.2")
print("0.1 + 0.2 =", price.toString())

// Python ML worker
score = py.run("return sum(x*x for x in data['n'])", { n: [1, 2, 3, 4] })
print("Python score:", score)`,
    output: `[th debug] capabilities={"fs":false,"net":false,"exec":false}
0.1 + 0.2 = 0.3
[th debug] py.run completed in 14.20ms
Python score: 30
[th debug] total time=15.10ms · space(heap delta)=0.0KB`
  },
  {
    id: "provenance",
    label: "provenance",
    command: "th verify examples/hello.th",
    code: `$ th keygen
Enter a secret passphrase: ********
Human key ready & auto-trusted in .typehuman/trusted.json

$ th sign examples/hello.th
Enter passphrase to sign as human: ********
Signed examples/hello.th (stored in .typehuman/sigs/)`,
    output: `VERIFIED: HUMAN_VERIFIED by yakkshit (0b391fe45dee...)`
  }
];

export function HeroTerminal() {
  const [active, setActive] = useState("hello");
  const [copied, setCopied] = useState(false);
  const current = TABS.find((t) => t.id === active) ?? TABS[0];

  function copyCmd() {
    navigator.clipboard?.writeText(current.command);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-2">
        <div className="flex items-center gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActive(tab.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-mono transition-colors ${
                active === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={copyCmd}
          className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-[11px] font-mono text-muted-foreground transition-colors hover:text-foreground"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {current.command}
        </button>
      </div>

      <ScrollArea maxHeight="max-h-64" className="p-4 font-mono text-xs sm:text-[13px] leading-relaxed">
        <pre className="text-card-foreground">
          <code>{current.code}</code>
        </pre>
      </ScrollArea>

      <ScrollArea maxHeight="max-h-36" className="border-t border-border bg-background/60 px-4 py-3 font-mono text-xs">
        <div className="mb-1 flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
          <Play className="h-3 w-3" /> Output
        </div>
        <pre className="text-foreground">
          <code>{current.output}</code>
        </pre>
      </ScrollArea>
    </div>
  );
}
