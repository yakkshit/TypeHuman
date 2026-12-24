export function ArchitectureGraph() {
  return (
    <div className="mb-12 overflow-hidden rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Compiler &amp; Vector Knowledge Graph Pipeline
        </span>
        <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          Deterministic IR
        </span>
      </div>

      <div className="overflow-x-auto shadcn-scroll">
        <svg
          viewBox="0 0 920 230"
          className="h-auto w-full min-w-[680px]"
          role="img"
          aria-label="TypeHuman Architecture and Knowledge Graph Flow"
        >
          {/* Connection lines */}
          <g stroke="var(--border)" strokeWidth="1.5" fill="none">
            <line x1="175" y1="115" x2="235" y2="115" />
            <line x1="405" y1="115" x2="470" y2="115" />
            <path d="M 640 115 C 680 115, 680 42, 725 42" />
            <path d="M 640 115 C 680 115, 680 90, 725 90" />
            <path d="M 640 115 C 680 115, 680 140, 725 140" />
            <path d="M 640 115 C 680 115, 680 188, 725 188" />
          </g>

          {/* Node 1: Human + AI */}
          <g>
            <rect
              x="15"
              y="70"
              width="160"
              height="90"
              rx="10"
              fill="var(--background)"
              stroke="var(--border)"
            />
            <text
              x="95"
              y="105"
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="13"
              fontWeight="600"
            >
              Human + AI
            </text>
            <text
              x="95"
              y="128"
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize="11"
              fontFamily="monospace"
            >
              x = 10 · fn · π · allow
            </text>
          </g>

          {/* Node 2: .th Compiler */}
          <g>
            <rect
              x="235"
              y="70"
              width="170"
              height="90"
              rx="10"
              fill="var(--background)"
              stroke="var(--border)"
            />
            <text
              x="320"
              y="105"
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="13"
              fontWeight="600"
            >
              .th Compiler (thc)
            </text>
            <text
              x="320"
              y="128"
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize="11"
              fontFamily="monospace"
            >
              AST Hash + Rules
            </text>
          </g>

          {/* Node 3: Knowledge Graph & Provenance */}
          <g>
            <rect
              x="470"
              y="62"
              width="170"
              height="106"
              rx="10"
              fill="var(--background)"
              stroke="var(--foreground)"
              strokeWidth="1.5"
            />
            <text
              x="555"
              y="98"
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="13"
              fontWeight="600"
            >
              Knowledge Graph
            </text>
            <text
              x="555"
              y="120"
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize="11"
              fontFamily="monospace"
            >
              Time/Space + allow
            </text>
            <text
              x="555"
              y="140"
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize="11"
              fontFamily="monospace"
            >
              Ed25519 Provenance
            </text>
          </g>

          {/* Target Nodes */}
          {[
            { y: 22, title: "Rust Native", sub: "Speed & OS" },
            { y: 70, title: "Python ML", sub: "AI & Tensors" },
            { y: 120, title: "Java / PHP / Go", sub: "--json Bridge" },
            { y: 168, title: "Exact Decimal", sub: "Base-10 Math" }
          ].map((t) => (
            <g key={t.title}>
              <rect
                x="725"
                y={t.y}
                width="180"
                height="40"
                rx="8"
                fill="var(--background)"
                stroke="var(--border)"
              />
              <text
                x="740"
                y={t.y + 24}
                fill="var(--foreground)"
                fontSize="12"
                fontWeight="600"
              >
                {t.title}
              </text>
              <text
                x="892"
                y={t.y + 24}
                textAnchor="end"
                fill="var(--muted-foreground)"
                fontSize="10"
                fontFamily="monospace"
              >
                {t.sub}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Step-by-step compiler execution stages */}
      <div className="mt-6 grid gap-3 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <div className="rounded-lg border border-border bg-background p-3 space-y-1">
          <div className="font-mono text-[11px] font-semibold text-primary">1. Preprocessor &amp; Lexer</div>
          <p className="text-muted-foreground">Normalizes Unicode math (π, ∑, ∫, √), <code>1..10</code> ranges, <code>|&gt;</code> pipes, and safe pointers (<code>-&gt;</code>).</p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3 space-y-1">
          <div className="font-mono text-[11px] font-semibold text-primary">2. Checker &amp; AST Hash</div>
          <p className="text-muted-foreground">Enforces <code>TH001–TH023</code>, validates <code>allow &#123; fs, net, exec &#125;</code>, and computes canonical SHA-256 + <code>th sign</code>.</p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3 space-y-1">
          <div className="font-mono text-[11px] font-semibold text-primary">3. Lowering &amp; Sandbox VM</div>
          <p className="text-muted-foreground">Lowers to strict JS/TS/TSX and executes inside an isolated <code>node:vm</code> context with capability-gated <code>os</code>/<code>rest</code>.</p>
        </div>
        <div className="rounded-lg border border-border bg-background p-3 space-y-1">
          <div className="font-mono text-[11px] font-semibold text-primary">4. Polyglot Bridges &amp; Profiler</div>
          <p className="text-muted-foreground">Runs SHA-256 cached native binaries (Rust/Go/C/Zig) &amp; <code>.typehuman/venv</code> (Python), reporting Time &amp; Heap in <code>th debug</code>.</p>
        </div>
      </div>
    </div>
  );
}
