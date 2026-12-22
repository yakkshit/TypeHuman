import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <span className="badge">v0.3.0 · Open Source (MIT)</span>
      <h1>TypeHuman (.th)</h1>
      <p className="lead">
        A deterministic, high-level polyglot orchestration language built on top
        of TypeScript — bridging Human intent, AI generation, and OS execution.
      </p>
      <p>
        <Link href="/playground" style={{ color: "var(--accent)" }}>
          Open Interactive .th Playground →
        </Link>
      </p>

      <div className="grid">
        <div className="card">
          <h3>Zero Legacy Traps</h3>
          <p>
            No <code>var</code>/<code>let</code>/<code>const</code> confusion,
            no <code>==</code> vs <code>===</code>, no <code>null</code> vs{" "}
            <code>undefined</code>, and no silent type coercion.
          </p>
        </div>
        <div className="card">
          <h3>Polyglot Adapters</h3>
          <p>
            Orchestrate <strong>Rust</strong> (speed &amp; OS),{" "}
            <strong>Python</strong> (ML via Arrow IPC), <strong>Go</strong>{" "}
            (services), and <strong>TypeScript</strong> from one <code>.th</code>{" "}
            file.
          </p>
        </div>
        <div className="card">
          <h3>Unforgeable Provenance</h3>
          <p>
            <code>th sign</code> binds hardware/SSH keys to the normalized{" "}
            <strong>AST hash</strong> so AI cannot spoof human verification.
          </p>
        </div>
      </div>

      <h2>Quick Start</h2>
      <pre>
        <code>{`git clone https://github.com/yakkshit/TypeHuman.git
cd TypeHuman
bun install
bun run th check examples/hello.th`}</code>
      </pre>

      <h2>Example (.th)</h2>
      <pre>
        <code>{`function momentum(mass: number, velocity: number): number {
  return mass * velocity;
}

function isZero(value: number): boolean {
  return value == 0;
}`}</code>
      </pre>

      <h2>Roadmap</h2>
      <ul>
        <li>
          <strong>Phase 1:</strong> Core <code>.th</code> checker, AST hashing,
          and CLI (<code>thc</code>).
        </li>
        <li>
          <strong>Phase 2:</strong> Rust (<code>napi-rs</code>) &amp; Python ML
          (<code>uv</code> + Apache Arrow) adapters, exact{" "}
          <code>decimal</code> math, and <code>allow &#123; ... &#125;</code>{" "}
          OS sandbox.
        </li>
        <li>
          <strong>Phase 3:</strong> Built-in Knowledge Graph (<code>th graph</code>
          ), Trace Debugger (<code>th debug</code>), and Smart LSP with
          Time/Space complexity hints.
        </li>
        <li>
          <strong>Phase 4:</strong> Interactive browser playground and Go
          adapter.
        </li>
      </ul>
    </main>
  );
}
