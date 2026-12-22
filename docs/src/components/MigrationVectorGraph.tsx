export function MigrationVectorGraph() {
  const sources = [
    { y: 20, lang: "TypeScript / JS", pain: "var/let/const · === · null/undefined" },
    { y: 80, lang: "Python", pain: "GIL · 0.1+0.2 drift · pip conflicts" },
    { y: 140, lang: "Rust / Go / C++", pain: "lifetimes · verbose boilerplate" },
    { y: 200, lang: "PHP / Java", pain: "legacy quirks · heavy runtime glue" }
  ];

  return (
    <div className="mb-10 overflow-hidden rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Why Developers Move to .th
        </span>
        <span className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          One Language · Zero Glue
        </span>
      </div>

      <div className="overflow-x-auto shadcn-scroll">
        <svg
          viewBox="0 0 920 264"
          className="h-auto w-full min-w-[680px]"
          role="img"
          aria-label="Migration arrows from TypeScript, Python, Rust, Go, PHP, and Java into TypeHuman (.th)"
        >
          <defs>
            <marker
              id="th-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--foreground)" />
            </marker>
          </defs>

          {/* Converging Arrows */}
          <g stroke="var(--border)" strokeWidth="1.75" fill="none">
            <path d="M 280 42 C 390 42, 420 132, 520 132" markerEnd="url(#th-arrow)" />
            <path d="M 280 102 C 390 102, 420 132, 520 132" markerEnd="url(#th-arrow)" />
            <path d="M 280 162 C 390 162, 420 132, 520 132" markerEnd="url(#th-arrow)" />
            <path d="M 280 222 C 390 222, 420 132, 520 132" markerEnd="url(#th-arrow)" />
          </g>

          {/* Source Language Cards */}
          {sources.map((s) => (
            <g key={s.lang}>
              <rect
                x="12"
                y={s.y}
                width="268"
                height="44"
                rx="8"
                fill="var(--background)"
                stroke="var(--border)"
              />
              <text
                x="26"
                y={s.y + 19}
                fill="var(--foreground)"
                fontSize="12"
                fontWeight="600"
              >
                {s.lang}
              </text>
              <text
                x="26"
                y={s.y + 34}
                fill="var(--muted-foreground)"
                fontSize="10"
                fontFamily="monospace"
              >
                {s.pain}
              </text>
            </g>
          ))}

          {/* Target .th Hub */}
          <g>
            <rect
              x="530"
              y="44"
              width="375"
              height="176"
              rx="14"
              fill="var(--background)"
              stroke="var(--foreground)"
              strokeWidth="1.75"
            />
            <text
              x="717"
              y="84"
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="20"
              fontWeight="700"
              fontFamily="monospace"
            >
              TypeHuman (.th)
            </text>
            <text
              x="717"
              y="112"
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize="12"
            >
              Human-first syntax · Exact math · Zero conflicts
            </text>
            <text
              x="717"
              y="142"
              textAnchor="middle"
              fill="var(--foreground)"
              fontSize="11"
              fontFamily="monospace"
            >
              x = 10 · fn · π · ∑ · ∫ · use a from &quot;pkg&quot;
            </text>
            <text
              x="717"
              y="168"
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize="11"
              fontFamily="monospace"
            >
              py.run · rust.run · go.run · php.run
            </text>
            <text
              x="717"
              y="194"
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize="11"
              fontFamily="monospace"
            >
              allow &#123; fs, net, exec &#125; · Ed25519 th sign
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
